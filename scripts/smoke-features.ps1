$ErrorActionPreference = 'Stop'
$base = if ($env:API_URL) { $env:API_URL } else { 'http://localhost:1337/api' }

function Login($email, $password) {
  $body = @{ identifier = $email; password = $password } | ConvertTo-Json
  (Invoke-RestMethod -Uri "$base/auth/local" -Method Post -Body $body -ContentType 'application/json').jwt
}

function Api($method, $path, $token, $body) {
  $request = @{ Uri = "$base$path"; Method = $method; Headers = @{} }
  if ($token) { $request.Headers['Authorization'] = "Bearer $token" }
  if ($body) {
    $request['Body'] = ($body | ConvertTo-Json -Depth 8)
    $request['ContentType'] = 'application/json'
  }
  Invoke-RestMethod @request
}

function Check($label, $condition, $detail) {
  $mark = if ($condition) { 'PASS' } else { 'FAIL' }
  "{0}  {1,-58} {2}" -f $mark, $label, $detail
}

$student = Login 'student@tanbirulacademy.com' 'Learn12345'
$admin   = Login 'admin@tanbirulacademy.com'   'Admin12345'

# ---------------------------------------------------------------- progress ----
'--- progress tracking ---'

$courses = (Api GET '/courses' $null $null).data
$course  = $courses | Where-Object { $_.lessonCount -gt 1 } | Select-Object -First 1
"course under test: $($course.title) ($($course.slug)), $($course.lessonCount) lessons"

try { Api POST '/enrollments' $student @{ courseId = $course.id } | Out-Null } catch {}

$before = (Api GET "/courses/$($course.slug)/my-progress" $student $null).data
$lesson = $before.lessons | Where-Object { $before.progress.completedLessonIds -notcontains $_.id } | Select-Object -First 1

if (-not $lesson) {
  # Everything is already complete - free one lesson up so the test has something to do.
  $lesson = $before.lessons[0]
  Api POST '/lesson-progresses/uncomplete' $student @{ lessonId = $lesson.id } | Out-Null
  $before = (Api GET "/courses/$($course.slug)/my-progress" $student $null).data
}

$marked = Api POST '/lesson-progresses/complete' $student @{ lessonId = $lesson.id }
$after  = (Api GET "/courses/$($course.slug)/my-progress" $student $null).data

Check 'completing a lesson raises the count' ($after.progress.completed -eq $before.progress.completed + 1) `
  "$($before.progress.completed) -> $($after.progress.completed) of $($after.progress.total)"

Check 'percentage matches completed/total' `
  ($after.progress.percentage -eq [math]::Round(($after.progress.completed / $after.progress.total) * 100)) `
  "$($after.progress.percentage)%"

Check 'the endpoint and the write agree' ($marked.data.progress.percentage -eq $after.progress.percentage) `
  "write said $($marked.data.progress.percentage)%, refetch says $($after.progress.percentage)%"

Check 'progress survives a refetch (stored, not in memory)' `
  ($after.progress.completedLessonIds -contains $lesson.id) "lesson $($lesson.id) listed as complete"

$undone = Api POST '/lesson-progresses/uncomplete' $student @{ lessonId = $lesson.id }
Check 'un-completing lowers the count again' `
  ($undone.data.progress.completed -eq $before.progress.completed) `
  "back to $($undone.data.progress.completed)"

# marking it complete again leaves the demo data as it started
Api POST '/lesson-progresses/complete' $student @{ lessonId = $lesson.id } | Out-Null

$otherStudent = Login 'student2@tanbirulacademy.com' 'Learn12345'
try { Api POST '/enrollments' $otherStudent @{ courseId = $course.id } | Out-Null } catch {}
$theirs = (Api GET "/courses/$($course.slug)/my-progress" $otherStudent $null).data

# The first student has one completed lesson at this point; the second has none,
# on the same course - so progress is per student, not a counter on the course.
Check 'progress is per student, not per course' `
  ($theirs.progress.completed -ne $after.progress.completed) `
  "student one: $($after.progress.percentage)%, student two: $($theirs.progress.percentage)%"

# -------------------------------------------------------------------- quiz ----
'--- quiz auto-grading ---'

# Prefer the demo course whose exam mixes MCQ and written questions.
$quizCourse = $courses | Where-Object { $_.hasQuiz -and $_.slug -eq 'modern-javascript-foundations' } | Select-Object -First 1
if (-not $quizCourse) { $quizCourse = $courses | Where-Object { $_.hasQuiz } | Select-Object -First 1 }
try { Api POST '/enrollments' $student @{ courseId = $quizCourse.id } | Out-Null } catch {}

$studentQuiz = (Api GET "/courses/$($quizCourse.slug)/quiz" $student $null).data
$staffQuiz   = (Api GET "/courses/$($quizCourse.slug)/quiz" $admin   $null).data

$studentJson = $studentQuiz | ConvertTo-Json -Depth 8
Check 'students never receive the answer key' (-not ($studentJson -match 'correctIndex')) `
  "$($studentQuiz.questions.Count) questions, no correctIndex field"
$firstMcq = $staffQuiz.questions | Where-Object { $_.type -ne 'written' } | Select-Object -First 1
Check 'staff do receive the answer key' ($null -ne $firstMcq.correctIndex) `
  'correctIndex present for the editor'
Check 'students never receive model answers' (-not ($studentJson -match 'modelAnswer')) `
  'written-question model answers stay on the server'

# MCQ: the option index. Written: some text when trying to get it right, an
# empty string (= automatically wrong) when trying to get it wrong.
$allCorrect = @($staffQuiz.questions | ForEach-Object { if ($_.type -eq 'written') { 'A considered written answer.' } else { $_.correctIndex } })
$allWrong   = @($staffQuiz.questions | ForEach-Object { if ($_.type -eq 'written') { '' } elseif ($_.correctIndex -eq 0) { 1 } else { 0 } })
$writtenIndexes = @(for ($i = 0; $i -lt $staffQuiz.questions.Count; $i++) { if ($staffQuiz.questions[$i].type -eq 'written') { $i } })

$perfect = (Api POST "/courses/$($quizCourse.slug)/quiz/submit" $student @{ answers = $allCorrect }).data

if ($writtenIndexes.Count -gt 0) {
  Check 'written answers wait for a staff mark' ($perfect.status -eq 'pending_review' -and $null -eq $perfect.passed) `
    "status=$($perfect.status), $($perfect.pendingCount) to mark"

  $grades = @($writtenIndexes | ForEach-Object { @{ questionIndex = $_; correct = $true; feedback = 'Well explained' } })
  $perfect = (Api PUT "/quiz-attempts/$($perfect.id)/grade" $admin @{ grades = $grades }).data
}

Check 'all-correct scores 100%' ($perfect.percentage -eq 100 -and $perfect.status -eq 'graded') `
  "$($perfect.score)/$($perfect.totalQuestions) = $($perfect.percentage)%, passed=$($perfect.passed)"

$failed = (Api POST "/courses/$($quizCourse.slug)/quiz/submit" $student @{ answers = $allWrong }).data
Check 'every-answer-wrong scores 0%' ($failed.score -eq 0) `
  "$($failed.score)/$($failed.totalQuestions) = $($failed.percentage)%, passed=$($failed.passed)"

Check 'the review explains each answer' ($failed.review.Count -eq $failed.totalQuestions) `
  "$($failed.review.Count) graded answers returned"

$attempts = (Api GET '/quiz-attempts/me' $student $null).data
Check 'attempts are stored and readable later' ($attempts.Count -ge 2) `
  "$($attempts.Count) attempts on record"

# -------------------------------------------------------------------- blog ----
'--- blog drafts ---'

$draft = (Api POST '/blog-posts' $admin @{
  title  = 'Smoke test draft'
  body   = 'This post exists only to prove drafts are invisible to the public.'
  status = 'draft'
}).data

$publicList = (Api GET '/blog-posts' $null $null).data
Check 'a draft is missing from the public list' (-not ($publicList.id -contains $draft.id)) `
  "public list holds $($publicList.Count) posts"

$draftStatus = 0
try {
  $draftStatus = [int](Invoke-WebRequest -Uri "$base/blog-posts/$($draft.slug)" -UseBasicParsing).StatusCode
} catch {
  $draftStatus = [int]$_.Exception.Response.StatusCode
}
Check 'a draft URL 404s for the public' ($draftStatus -eq 404) "GET /blog-posts/$($draft.slug) -> $draftStatus"

Api PUT "/blog-posts/$($draft.id)" $admin @{ status = 'published' } | Out-Null
$published = (Api GET "/blog-posts/$($draft.slug)" $null $null).data
Check 'publishing makes it public' ($published.id -eq $draft.id) "published on $($published.publishedDate)"

Api DELETE "/blog-posts/$($draft.id)" $admin $null | Out-Null
'cleaned up the smoke-test post'

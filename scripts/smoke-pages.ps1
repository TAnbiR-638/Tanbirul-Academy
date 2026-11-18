$ErrorActionPreference = 'Continue'
$site = if ($env:SITE_URL) { $env:SITE_URL } else { 'http://localhost:3000' }
$api  = if ($env:API_URL) { $env:API_URL } else { 'http://localhost:1337/api' }

<#
  Renders every page of the app once per role and checks the status code plus a
  distinctive phrase. Run it with both servers up:

      npm run develop   (backend, port 1337)
      npm run dev       (frontend, port 3000)
      ./scripts/smoke-pages.ps1
#>

function SignIn($email, $password) {
  # The login page posts a Server Action; signing in through the API and setting
  # the same httpOnly cookie the app reads gets us an authenticated session.
  $jwt = (Invoke-RestMethod -Uri "$api/auth/local" -Method Post -ContentType 'application/json' `
    -Body (@{ identifier = $email; password = $password } | ConvertTo-Json)).jwt

  $session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
  $session.Cookies.Add((New-Object System.Net.Cookie('ta_token', $jwt, '/', 'localhost')))
  return @{ session = $session; jwt = $jwt }
}

function Api($path, $jwt) {
  $headers = @{}
  if ($jwt) { $headers['Authorization'] = "Bearer $jwt" }
  Invoke-RestMethod -Uri "$api$path" -Headers $headers
}

function Page($label, $path, $account, $expectStatus, $mustContain) {
  $status = 0
  $body = ''
  try {
    $request = @{ Uri = "$site$path"; UseBasicParsing = $true; MaximumRedirection = 0 }
    if ($account) { $request['WebSession'] = $account.session }
    $r = Invoke-WebRequest @request
    $status = [int]$r.StatusCode
    $body = $r.Content
  } catch {
    if ($_.Exception.Response) {
      $status = [int]$_.Exception.Response.StatusCode
      try {
        $body = (New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())).ReadToEnd()
      } catch {}
    } else {
      $status = "err: $($_.Exception.Message)"
    }
  }

  $ok = ($status -eq $expectStatus)
  $note = "$status"
  if ($ok -and $mustContain) {
    $found = $body -match [regex]::Escape($mustContain)
    $ok = $found
    $note = if ($found) { "$status, found '$mustContain'" } else { "$status, MISSING '$mustContain'" }
  }
  $mark = if ($ok) { 'PASS' } else { 'FAIL' }
  "{0}  {1,-46} expected {2}  got {3}" -f $mark, $label, $expectStatus, $note
}

$admin      = SignIn 'admin@tanbirulacademy.com'      'Admin12345'
$manager    = SignIn 'manager@tanbirulacademy.com'    'Manager12345'
$instructor = SignIn 'instructor@tanbirulacademy.com' 'Teach12345'
$student    = SignIn 'student@tanbirulacademy.com'    'Learn12345'

# Real ids, so the dynamic routes are exercised rather than guessed at.
$courses      = (Api '/courses' $null).data
$enrolled     = (Api '/enrollments/me' $student.jwt).data | Select-Object -First 1
$ownCourse    = (Api '/courses/mine' $instructor.jwt).data | Select-Object -First 1
$publishedPost = (Api '/blog-posts' $null).data | Select-Object -First 1
$draftPost    = (Api '/blog-posts/mine' $admin.jwt).data | Where-Object { $_.status -eq 'draft' } | Select-Object -First 1
$firstLesson  = (Api "/courses/$($enrolled.course.slug)/my-progress" $student.jwt).data.lessons | Select-Object -First 1

'--- public pages ---'
Page 'landing'                  '/'                                 $null 200 'Tanbirul Academy'
Page 'course catalogue'         '/courses'                          $null 200 'Browse everything published'
Page 'catalogue search'         '/courses?q=strapi'                 $null 200 'Search'
Page 'course detail'            "/courses/$($courses[0].slug)"      $null 200 $courses[0].title
Page 'blog list'                '/blog'                             $null 200 'Blog'
Page 'published post'           "/blog/$($publishedPost.slug)"      $null 200 $publishedPost.title
Page 'draft post is 404 in public' "/blog/$($draftPost.slug)"       $null 404
Page 'login'                    '/login'                            $null 200 'Sign in'
Page 'register'                 '/register'                         $null 200 'Create your account'

'--- signed out: protected pages redirect (307) ---'
Page 'my-courses'               '/my-courses'                       $null 307
Page 'my-results'               '/my-results'                       $null 307
Page 'learn'                    "/learn/$($courses[0].slug)"        $null 307
Page 'manage'                   '/manage'                           $null 307
Page 'admin'                    '/admin'                            $null 307

'--- student ---'
Page 'my courses'               '/my-courses'                       $student 200 'My Courses'
Page 'my results'               '/my-results'                       $student 200 'My Results'
Page 'course player'            "/learn/$($enrolled.course.slug)"   $student 200 'Lessons'
Page 'lesson'                   "/learn/$($enrolled.course.slug)/lessons/$($firstLesson.id)" $student 200 $firstLesson.title
Page 'quiz'                     "/learn/$($enrolled.course.slug)/quiz" $student 200 'Submit answers'
Page 'staff area refused'       '/manage'                           $student 307
Page 'admin panel refused'      '/admin'                            $student 307

'--- instructor ---'
Page 'own course library'       '/manage'                           $instructor 200 'My teaching'
Page 'new course form'          '/manage/courses/new'               $instructor 200 'New course'
Page 'own course editor'        "/manage/courses/$($ownCourse.id)"  $instructor 200 'Course details'
Page 'own course quiz editor'   "/manage/courses/$($ownCourse.id)/quiz" $instructor 200 'Pass mark'
Page 'own students'             "/manage/courses/$($ownCourse.id)/students" $instructor 200 'Best quiz score'
Page 'own course grading'       "/manage/courses/$($ownCourse.id)/grading" $instructor 200 'Mark written answers'
Page 'blog editor refused'      '/manage/blog'                      $instructor 307
Page 'admin panel refused'      '/admin'                            $instructor 307

'--- content manager ---'
Page 'all courses'              '/manage'                           $manager 200 'Every course on the platform'
Page 'blog editor'              '/manage/blog'                      $manager 200 'Write a post'
Page 'new post'                 '/manage/blog/new'                  $manager 200 'Save as draft'
Page 'admin panel refused'      '/admin'                            $manager 307

'--- admin ---'
Page 'admin overview'           '/admin'                            $admin 200 'Users by role'
Page 'users and roles'          '/admin/users'                      $admin 200 'Add user'
Page 'all courses'              '/manage'                           $admin 200 'Every course on the platform'
Page 'all blog posts'           '/manage/blog'                      $admin 200 'Every post on the platform'
Page 'edit a draft'             "/manage/blog/$($draftPost.id)"     $admin 200 'This is a draft'

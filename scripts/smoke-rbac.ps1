$ErrorActionPreference = 'Continue'
$base = if ($env:API_URL) { $env:API_URL } else { 'http://localhost:1337/api' }

function Login($email, $password) {
  $body = @{ identifier = $email; password = $password } | ConvertTo-Json
  $r = Invoke-RestMethod -Uri "$base/auth/local" -Method Post -Body $body -ContentType 'application/json'
  return $r.jwt
}

function Probe($label, $method, $path, $token, $expected) {
  $request = @{
    Uri             = "$base$path"
    Method          = $method
    UseBasicParsing = $true
    Headers         = @{}
  }
  if ($token) { $request.Headers['Authorization'] = "Bearer $token" }
  if ($method -ne 'GET') {
    $request['Body'] = '{}'
    $request['ContentType'] = 'application/json'
  }

  $status = 0
  try {
    $status = [int](Invoke-WebRequest @request).StatusCode
  } catch {
    if ($_.Exception.Response) {
      $status = [int]$_.Exception.Response.StatusCode
    } else {
      $status = "err: $($_.Exception.Message)"
    }
  }
  $mark = if ($status -eq $expected) { 'PASS' } else { 'FAIL' }
  "{0}  {1,-52} expected {2}  got {3}" -f $mark, $label, $expected, $status
}

$admin      = Login 'admin@tanbirulacademy.com'      'Admin12345'
$manager    = Login 'manager@tanbirulacademy.com'    'Manager12345'
$instructor = Login 'instructor@tanbirulacademy.com' 'Teach12345'
$student    = Login 'student@tanbirulacademy.com'    'Learn12345'

'--- public ---'
Probe 'anonymous GET /courses'            GET '/courses'              $null 200
Probe 'anonymous GET /blog-posts'         GET '/blog-posts'           $null 200
Probe 'anonymous GET /courses/mine'       GET '/courses/mine'         $null 403
Probe 'anonymous GET /admin-panel/stats'  GET '/admin-panel/stats'    $null 403
Probe 'anonymous GET /blog-posts/mine'    GET '/blog-posts/mine'      $null 403

'--- admin panel (admin only) ---'
Probe 'admin      GET /admin-panel/stats' GET '/admin-panel/stats'    $admin      200
Probe 'admin      GET /admin-panel/users' GET '/admin-panel/users'    $admin      200
Probe 'manager    GET /admin-panel/users' GET '/admin-panel/users'    $manager    403
Probe 'instructor GET /admin-panel/users' GET '/admin-panel/users'    $instructor 403
Probe 'student    GET /admin-panel/stats' GET '/admin-panel/stats'    $student    403
Probe 'manager    POST /admin-panel/users' POST '/admin-panel/users'  $manager    403
Probe 'student    POST /admin-panel/users' POST '/admin-panel/users'  $student    403
Probe 'admin      POST /admin-panel/users' POST '/admin-panel/users'  $admin      400

'--- staff course area ---'
Probe 'admin      GET /courses/mine'      GET '/courses/mine'         $admin      200
Probe 'manager    GET /courses/mine'      GET '/courses/mine'         $manager    200
Probe 'instructor GET /courses/mine'      GET '/courses/mine'         $instructor 200
Probe 'student    GET /courses/mine'      GET '/courses/mine'         $student    403
Probe 'student    POST /courses'          POST '/courses'             $student    403

'--- blog editor (admin + content manager) ---'
Probe 'admin      GET /blog-posts/mine'   GET '/blog-posts/mine'      $admin      200
Probe 'manager    GET /blog-posts/mine'   GET '/blog-posts/mine'      $manager    200
Probe 'instructor GET /blog-posts/mine'   GET '/blog-posts/mine'      $instructor 403
Probe 'student    GET /blog-posts/mine'   GET '/blog-posts/mine'      $student    403
Probe 'instructor POST /blog-posts'       POST '/blog-posts'          $instructor 403

'--- student-only ---'
Probe 'student    GET /enrollments/me'    GET '/enrollments/me'       $student    200
Probe 'instructor GET /enrollments/me'    GET '/enrollments/me'       $instructor 403
Probe 'student    GET /quiz-attempts/me'  GET '/quiz-attempts/me'     $student    200
Probe 'admin      GET /quiz-attempts/me'  GET '/quiz-attempts/me'     $admin      403
Probe 'admin      POST /enrollments'      POST '/enrollments'         $admin      403

'--- grading written answers (staff only) ---'
Probe 'student    PUT /quiz-attempts/x/grade' PUT '/quiz-attempts/x/grade' $student 403
Probe 'instructor PUT /quiz-attempts/x/grade' PUT '/quiz-attempts/x/grade' $instructor 404

'--- sign-up only through /account/register ---'
Probe 'anonymous POST /auth/local/register' POST '/auth/local/register' $null 403

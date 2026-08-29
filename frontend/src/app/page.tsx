import { getSession } from '@/lib/session';
import { homePathFor } from '@/lib/roles';
import { listCourses, listPublishedPosts } from '@/lib/data';
import { formatDate } from '@/lib/format';
import { CourseCard } from '@/components/course-card';
import Link from 'next/link';

export default async function HomePage() {
  const [user, courses, posts] = await Promise.all([
    getSession(),
    listCourses({ page: 1 }),
    listPublishedPosts({ page: 1 }),
  ]);

  const featured = courses.data.slice(0, 3);
  const latestPosts = posts.data.slice(0, 2);

  return (
    <div className="space-y-0 -mx-4 -mt-10">

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden dot-grid"
        style={{
          background: 'linear-gradient(135deg, #030a09 0%, #0a1a18 50%, #0f2e28 100%)',
          minHeight: '88vh',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        {/* Glow orbs */}
        <div
          className="pointer-events-none absolute"
          style={{
            top: '-10%', left: '-5%', width: '500px', height: '500px',
            background: 'radial-gradient(circle, rgba(20,184,166,0.18) 0%, transparent 70%)',
            borderRadius: '50%',
          }}
        />
        <div
          className="pointer-events-none absolute"
          style={{
            bottom: '-15%', right: '-8%', width: '600px', height: '600px',
            background: 'radial-gradient(circle, rgba(163,230,53,0.08) 0%, transparent 70%)',
            borderRadius: '50%',
          }}
        />

        <div className="relative mx-auto w-full max-w-7xl px-5 py-24">
          <div className="grid items-center gap-14 lg:grid-cols-2">

            {/* Left: copy */}
            <div className="animate-fade-up">
              <div
                className="mb-5 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-widest"
                style={{ background: 'rgba(20,184,166,0.12)', color: '#5eead4', border: '1px solid rgba(20,184,166,0.25)' }}
              >
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ background: '#2dd4bf', boxShadow: '0 0 6px #2dd4bf' }}
                />
                Learning Management System
              </div>

              <h1
                className="text-5xl font-bold leading-tight tracking-tight sm:text-6xl lg:text-7xl"
                style={{ fontFamily: 'Space Grotesk, sans-serif', color: '#f0fdfa' }}
              >
                Learn Smarter,{' '}
                <span className="gradient-text">Grow Faster.</span>
              </h1>

              <p className="mt-6 max-w-lg text-lg leading-relaxed" style={{ color: 'rgba(240,253,250,0.6)' }}>
                Tanbirul Academy hosts structured courses with ordered lessons, auto-graded quizzes and real-time progress tracking. For students, instructors, and admins alike.
              </p>

              <div className="mt-10 flex flex-wrap gap-4">
                {user ? (
                  <Link
                    href={homePathFor(user.role)}
                    className="rounded-xl px-7 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:scale-105"
                    style={{ background: 'linear-gradient(135deg,#14b8a6,#0d9488)', boxShadow: '0 0 24px rgba(20,184,166,0.4)' }}
                  >
                    Go to Dashboard →
                  </Link>
                ) : (
                  <Link
                    href="/register"
                    className="rounded-xl px-7 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:scale-105"
                    style={{ background: 'linear-gradient(135deg,#14b8a6,#0d9488)', boxShadow: '0 0 24px rgba(20,184,166,0.4)' }}
                  >
                    Start for Free →
                  </Link>
                )}
                <Link
                  href="/courses"
                  className="rounded-xl px-7 py-3.5 text-sm font-semibold transition-all duration-200 hover:scale-105"
                  style={{ background: 'rgba(20,184,166,0.08)', color: '#5eead4', border: '1px solid rgba(20,184,166,0.3)' }}
                >
                  Browse Courses
                </Link>
              </div>
            </div>

            {/* Right: role cards */}
            <div className="flex flex-col gap-4 animate-fade-up" style={{ animationDelay: '0.15s' }}>
              {[
                { role: 'Student', icon: '🎓', text: 'Enroll in courses, work through ordered lessons, and take auto-graded quizzes.', color: '#14b8a6' },
                { role: 'Instructor', icon: '👨‍🏫', text: 'Build your own courses, lessons and quizzes — track student progress in real time.', color: '#a3e635' },
                { role: 'Content Manager', icon: '📝', text: 'Manage the full course catalogue and write the platform blog.', color: '#f59e0b' },
                { role: 'Admin', icon: '🛡️', text: 'Full platform control — users, roles, and system-wide statistics.', color: '#e879f9' },
              ].map((entry, i) => (
                <div
                  key={entry.role}
                  className="glass-card flex items-start gap-4 p-4 transition-all duration-300 hover:scale-[1.02]"
                  style={{ animationDelay: `${0.1 * i}s` }}
                >
                  <span className="text-2xl">{entry.icon}</span>
                  <div>
                    <p className="font-semibold" style={{ color: entry.color, fontFamily: 'Space Grotesk, sans-serif' }}>{entry.role}</p>
                    <p className="mt-0.5 text-sm leading-relaxed" style={{ color: 'rgba(240,253,250,0.55)' }}>{entry.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS STRIP ─────────────────────────────────────────── */}
      <section style={{ background: 'linear-gradient(90deg, #0a1a18, #0f766e 50%, #0a1a18)' }}>
        <div className="mx-auto max-w-7xl px-5 py-10">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              { value: `${courses.meta.total}+`, label: 'Courses Available' },
              { value: '500+', label: 'Active Students' },
              { value: '50+', label: 'Expert Instructors' },
              { value: '100%', label: 'Progress Tracked' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p
                  className="text-3xl font-bold sm:text-4xl"
                  style={{ color: '#2dd4bf', fontFamily: 'Space Grotesk, sans-serif', textShadow: '0 0 20px rgba(45,212,191,0.4)' }}
                >
                  {stat.value}
                </p>
                <p className="mt-1 text-sm" style={{ color: 'rgba(240,253,250,0.55)' }}>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHY TANBIRUL ACADEMY ─────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-20">
        <div className="mb-12 text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest" style={{ color: '#0d9488' }}>Why Choose Us</p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Everything you need to{' '}
            <span
              style={{
                background: 'linear-gradient(135deg, #14b8a6, #0d9488)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              succeed
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-500">
            A full-featured LMS built for modern learners — structured, measurable, and beautifully designed.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: '📚', title: 'Structured Curriculum',
              desc: 'Courses are broken into ordered lessons so learners always know what comes next.',
              accent: '#14b8a6',
            },
            {
              icon: '⚡', title: 'Auto-graded Quizzes',
              desc: 'Instantly graded quizzes give learners immediate feedback on every lesson.',
              accent: '#a3e635',
            },
            {
              icon: '📊', title: 'Real-time Progress',
              desc: 'Track progress through an intuitive dashboard with completion indicators.',
              accent: '#f59e0b',
            },
            {
              icon: '👥', title: 'Multi-role System',
              desc: 'Students, Instructors, Content Managers, and Admins — each with tailored access.',
              accent: '#e879f9',
            },
            {
              icon: '✍️', title: 'Integrated Blog',
              desc: 'Publish articles and tutorials alongside your courses on the same platform.',
              accent: '#38bdf8',
            },
            {
              icon: '🔐', title: 'Secure & Reliable',
              desc: 'Session-based auth, role-based guards, and a fast, typed Next.js backend.',
              accent: '#fb923c',
            },
          ].map((f) => (
            <div
              key={f.title}
              className="glass-card-light rounded-2xl p-6 transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
              style={{ borderColor: `${f.accent}22` }}
            >
              <div
                className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl text-xl"
                style={{ background: `${f.accent}18`, border: `1px solid ${f.accent}30` }}
              >
                {f.icon}
              </div>
              <h3 className="text-base font-semibold text-slate-800" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                {f.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURED COURSES ─────────────────────────────────────── */}
      {featured.length > 0 && (
        <section style={{ background: '#f0fdfa' }} className="px-5 py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-widest" style={{ color: '#0d9488' }}>Catalogue</p>
                <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  Fresh from the catalogue
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  {courses.meta.total} course{courses.meta.total === 1 ? '' : 's'} available right now.
                </p>
              </div>
              <Link
                href="/courses"
                className="rounded-lg px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:scale-105"
                style={{ background: 'linear-gradient(135deg,#14b8a6,#0d9488)', color: '#fff' }}
              >
                See all courses →
              </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((course) => (
                <CourseCard key={course.id} course={course} href={`/courses/${course.slug}`} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── BLOG PREVIEWS ────────────────────────────────────────── */}
      {latestPosts.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest" style={{ color: '#0d9488' }}>Blog</p>
              <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                From the blog
              </h2>
            </div>
            <Link href="/blog" className="text-sm font-semibold transition-colors hover:text-brand-700" style={{ color: '#0d9488' }}>
              All posts →
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {latestPosts.map((post) => (
              <div
                key={post.id}
                className="glass-card-light rounded-2xl p-7 transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
              >
                <p className="text-xs font-medium" style={{ color: '#0d9488' }}>{formatDate(post.publishedDate)}</p>
                <h3 className="mt-2 text-lg font-semibold text-slate-800" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  <Link href={`/blog/${post.slug}`} className="transition-colors hover:text-brand-700">
                    {post.title}
                  </Link>
                </h3>
                {post.excerpt && <p className="mt-2.5 text-sm leading-relaxed text-slate-500">{post.excerpt}</p>}
                <Link
                  href={`/blog/${post.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors hover:text-brand-700"
                  style={{ color: '#0d9488' }}
                >
                  Read more →
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── CTA BANNER ───────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #030a09 0%, #0a1a18 50%, #0f766e 100%)' }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at 70% 50%, rgba(20,184,166,0.15) 0%, transparent 60%)',
          }}
        />
        <div className="relative mx-auto max-w-4xl px-5 py-24 text-center">
          <p
            className="mb-4 inline-block rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-widest"
            style={{ background: 'rgba(163,230,53,0.12)', color: '#a3e635', border: '1px solid rgba(163,230,53,0.25)' }}
          >
            Ready to level up?
          </p>
          <h2
            className="text-4xl font-bold sm:text-5xl"
            style={{ fontFamily: 'Space Grotesk, sans-serif', color: '#f0fdfa' }}
          >
            Start your learning journey <span className="gradient-text">today.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base" style={{ color: 'rgba(240,253,250,0.55)' }}>
            Join hundreds of students already learning on Tanbirul Academy. Create your free account and enroll in your first course in minutes.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              href="/register"
              className="rounded-xl px-8 py-4 text-sm font-semibold text-white transition-all duration-200 hover:scale-105"
              style={{ background: 'linear-gradient(135deg,#14b8a6,#0d9488)', boxShadow: '0 0 28px rgba(20,184,166,0.45)' }}
            >
              Create Free Account
            </Link>
            <Link
              href="/courses"
              className="rounded-xl px-8 py-4 text-sm font-semibold transition-all duration-200 hover:scale-105"
              style={{ background: 'rgba(20,184,166,0.1)', color: '#5eead4', border: '1px solid rgba(20,184,166,0.3)' }}
            >
              Browse Courses
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}


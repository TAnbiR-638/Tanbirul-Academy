'use strict';

const { ROLES } = require('../rbac/roles');
const { slugify } = require('../utils/slug');

const userQuery = (strapi) => strapi.db.query('plugin::users-permissions.user');

const roleId = async (strapi, type) => {
  const role = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type } });
  return role?.id ?? null;
};

/** Creates a user only if that email is free, and returns the user either way. */
const ensureUser = async (strapi, { email, username, password, fullName, role }) => {
  const existing = await userQuery(strapi).findOne({ where: { email }, populate: { role: true } });
  if (existing) return existing;

  return strapi.plugin('users-permissions').service('user').add({
    username,
    email,
    password,
    fullName,
    provider: 'local',
    confirmed: true,
    blocked: false,
    role: await roleId(strapi, role),
  });
};

/**
 * The very first admin. Without this you would have no way into the admin panel
 * on a fresh deploy, because only an admin can grant the admin role.
 */
const ensureFirstAdmin = async (strapi) => {
  const email = process.env.SEED_ADMIN_EMAIL || 'admin@tanbirulacademy.com';
  const adminCount = await userQuery(strapi).count({ where: { role: { type: ROLES.ADMIN } } });

  if (adminCount > 0) return null;

  const admin = await ensureUser(strapi, {
    email,
    username: process.env.SEED_ADMIN_USERNAME || 'admin',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin12345',
    fullName: 'Platform Admin',
    role: ROLES.ADMIN,
  });

  strapi.log.info(`[tanbirul-academy] first admin created: ${email}`);
  return admin;
};

const DEMO_COURSES = [
  {
    title: 'Modern JavaScript Foundations',
    description:
      'Start from variables and end up writing async code with confidence. Built for people who want the fundamentals to actually stick.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?auto=format&fit=crop&w=1200&q=60',
    lessons: [
      {
        title: 'Values, variables and scope',
        content:
          'let and const are block scoped, var is function scoped. Prefer const until you have a reason to reassign - it removes a whole class of bugs where a value changes somewhere you did not expect.',
      },
      {
        title: 'Functions and the callback pattern',
        content:
          'Functions are values in JavaScript: you can store them, pass them around and return them. That single idea is what makes array methods, event handlers and middleware possible.',
      },
      {
        title: 'Arrays in practice: map, filter, reduce',
        content:
          'map transforms every item, filter keeps some of them, reduce folds the whole list into one value. Most data shaping in a real app is a chain of these three.',
        videoUrl: 'https://www.youtube.com/watch?v=rRgD1yVwIvE',
      },
      {
        title: 'Promises and async / await',
        content:
          'A promise represents a value that is not ready yet. async/await is the same thing with flatter syntax - remember that await only pauses the function it is written in, not the whole program.',
      },
    ],
    quiz: {
      title: 'JavaScript Foundations quiz',
      passingScore: 60,
      questions: [
        {
          prompt: 'Which declaration creates a block scoped binding you cannot reassign?',
          options: ['var', 'let', 'const', 'function'],
          correctIndex: 2,
        },
        {
          prompt: 'What does Array.prototype.filter return?',
          options: [
            'The first matching item',
            'A new array with the items that passed the test',
            'The original array, mutated',
            'A boolean',
          ],
          correctIndex: 1,
        },
        {
          prompt: '`await` can only be used inside...',
          options: ['any function', 'an async function or a module top level', 'a loop', 'a class'],
          correctIndex: 1,
        },
        {
          type: 'written',
          prompt: 'In one or two sentences, explain when you would choose `let` over `const`.',
          modelAnswer:
            'Use let only when the binding has to be reassigned later (a counter, an accumulator). Default to const otherwise.',
        },
      ],
    },
  },
  {
    title: 'Building APIs with Strapi',
    description:
      'Content types, relations, custom controllers and role based access control - the parts you need to ship a real backend rather than a demo.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1200&q=60',
    lessons: [
      {
        title: 'Content types and relations',
        content:
          'Model the nouns first. A course has many lessons, a lesson belongs to one course - get the relation direction right and every query afterwards gets easier.',
      },
      {
        title: 'Custom controllers and services',
        content:
          'Controllers read the request and shape the response. Services hold the logic you want to reuse. Keeping business rules in services is what stops two endpoints from disagreeing.',
      },
      {
        title: 'Policies and route level access control',
        content:
          'A policy runs before the controller and can reject the request outright. Roles belong in policies; ownership checks ("is this my course?") need the record, so they belong in the controller.',
      },
    ],
    quiz: {
      title: 'Strapi backend quiz',
      passingScore: 60,
      questions: [
        {
          prompt: 'Where does a role check belong in Strapi?',
          options: [
            'In the React component that renders the button',
            'In a route policy on the backend',
            'In localStorage',
            'Nowhere, the JWT is enough',
          ],
          correctIndex: 1,
        },
        {
          prompt: 'Why keep shared logic in a service instead of a controller?',
          options: [
            'Services are faster',
            'So several endpoints reuse the same rules and cannot drift apart',
            'Controllers cannot use await',
            'It is required by Strapi',
          ],
          correctIndex: 1,
        },
      ],
    },
  },
];

const DEMO_POSTS = [
  {
    title: 'How we think about progress tracking',
    excerpt:
      'Storing a percentage is easy and wrong. Here is why we store completions instead and derive the number.',
    body: `A progress bar looks like a number, so the tempting design is to store that number on the enrollment and bump it every time a lesson is finished.\n\nWe do not do that. Instead every completed lesson is a row: (student, lesson, course, completedAt). The percentage is derived on read.\n\nThe reason is drift. A stored counter has to be corrected when a lesson is deleted, when a course gains a lesson, when a request is retried, when two tabs submit at once. A derived number cannot drift, because there is nothing to keep in sync - the rows are the truth.\n\nIt also gives us the "which lessons are done" list for free, which is what the lesson sidebar needs anyway.`,
    status: 'published',
  },
  {
    title: 'Coming soon: study streaks',
    excerpt: 'A draft, so you can see that unpublished posts stay invisible to students.',
    body:
      'This post is saved as a draft. It is filtered out of the public blog query on the server, so it is not merely hidden in the UI - it never leaves the database.',
    status: 'draft',
  },
];

/**
 * Demo content so a fresh install is immediately explorable. Guarded twice:
 * only when SEED_DEMO_DATA is on, and only while there are no courses yet.
 */
const seedDemoContent = async (strapi, admin) => {
  if (process.env.SEED_DEMO_DATA !== 'true') return;

  const courseCount = await strapi.documents('api::course.course').count({});
  if (courseCount > 0) return;

  const contentManager = await ensureUser(strapi, {
    email: 'manager@tanbirulacademy.com',
    username: 'manager',
    password: 'Manager12345',
    fullName: 'Nusrat Jahan',
    role: ROLES.CONTENT_MANAGER,
  });

  const instructor = await ensureUser(strapi, {
    email: 'instructor@tanbirulacademy.com',
    username: 'instructor',
    password: 'Teach12345',
    fullName: 'Rafid Hasan',
    role: ROLES.INSTRUCTOR,
  });

  const student = await ensureUser(strapi, {
    email: 'student@tanbirulacademy.com',
    username: 'student',
    password: 'Learn12345',
    fullName: 'Ayesha Karim',
    role: ROLES.STUDENT,
  });

  // A second student in the same course, so per-student progress is visibly
  // per-student: one of them has completed a lesson, the other has not.
  const secondStudent = await ensureUser(strapi, {
    email: 'student2@tanbirulacademy.com',
    username: 'student2',
    password: 'Learn12345',
    fullName: 'Tanvir Ahmed',
    role: ROLES.STUDENT,
  });

  const owners = [instructor, contentManager];
  const createdCourses = [];

  for (let index = 0; index < DEMO_COURSES.length; index += 1) {
    const blueprint = DEMO_COURSES[index];

    const course = await strapi.documents('api::course.course').create({
      data: {
        title: blueprint.title,
        slug: slugify(blueprint.title),
        description: blueprint.description,
        coverImageUrl: blueprint.coverImageUrl,
        owner: owners[index % owners.length].id,
      },
    });

    for (let position = 0; position < blueprint.lessons.length; position += 1) {
      const lesson = blueprint.lessons[position];
      await strapi.documents('api::lesson.lesson').create({
        data: {
          title: lesson.title,
          content: lesson.content,
          videoUrl: lesson.videoUrl ?? null,
          order: position + 1,
          course: course.id,
        },
      });
    }

    await strapi.documents('api::quiz.quiz').create({
      data: { ...blueprint.quiz, course: course.id },
    });

    createdCourses.push(course);
  }

  // Enroll both demo students in the first course and complete one lesson for
  // one of them, so the progress bar shows something real on first login.
  const [firstCourse] = createdCourses;
  if (firstCourse) {
    for (const learner of [student, secondStudent]) {
      await strapi.documents('api::enrollment.enrollment').create({
        data: { student: learner.id, course: firstCourse.id, enrolledAt: new Date().toISOString() },
      });
    }

    const lessons = await strapi.documents('api::lesson.lesson').findMany({
      filters: { course: { documentId: firstCourse.documentId } },
      sort: 'order:asc',
      limit: 1,
    });

    if (lessons[0]) {
      await strapi.documents('api::lesson-progress.lesson-progress').create({
        data: {
          student: student.id,
          lesson: lessons[0].id,
          course: firstCourse.id,
          completedAt: new Date().toISOString(),
        },
      });
    }
  }

  const author = contentManager ?? admin;
  for (const post of DEMO_POSTS) {
    await strapi.documents('api::blog-post.blog-post').create({
      data: {
        ...post,
        slug: slugify(post.title),
        publishedDate: post.status === 'published' ? new Date().toISOString() : null,
        author: author.id,
      },
    });
  }

  strapi.log.info('[tanbirul-academy] demo courses, quizzes and blog posts seeded');
};

const seed = async (strapi) => {
  const admin = await ensureFirstAdmin(strapi);
  await seedDemoContent(strapi, admin);
};

module.exports = { seed };

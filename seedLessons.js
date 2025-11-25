import admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

const projectId = process.env.FIREBASE_PROJECT_ID;
admin.initializeApp({
  credential: admin.credential.applicationDefault(),
  projectId
});

const db = admin.firestore();

const sampleLessons = [
  {
    title: 'Introduction to JavaScript',
    durationMinutes: 15,
    tags: ['core', 'programming', 'beginner'],
    content: `Learn the fundamentals of JavaScript programming.
    
JavaScript is a versatile programming language used for web development. In this lesson, you'll learn:
- Variables and data types
- Functions and scope
- Basic control structures
- Working with arrays and objects

JavaScript powers interactive websites and is essential for modern web development.`,
    quiz: [
      {
        question: 'What keyword is used to declare a variable in JavaScript?',
        options: ['var', 'variable', 'let', 'Both var and let'],
        answerIndex: 3
      },
      {
        question: 'Which data type is NOT primitive in JavaScript?',
        options: ['string', 'number', 'object', 'boolean'],
        answerIndex: 2
      }
    ],
    createdAt: Date.now()
  },
  {
    title: 'Python Basics',
    durationMinutes: 20,
    tags: ['core', 'programming', 'beginner'],
    content: `Master Python programming fundamentals.

Python is known for its simple, readable syntax. This lesson covers:
- Python syntax and indentation
- Lists, tuples, and dictionaries
- Loops and conditionals
- Functions and modules

Python is widely used in data science, web development, and automation.`,
    quiz: [
      {
        question: 'What is the correct way to create a list in Python?',
        options: ['list = (1, 2, 3)', 'list = [1, 2, 3]', 'list = {1, 2, 3}', 'list = <1, 2, 3>'],
        answerIndex: 1
      },
      {
        question: 'Which keyword is used to define a function in Python?',
        options: ['function', 'def', 'func', 'define'],
        answerIndex: 1
      },
      {
        question: 'What does indentation signify in Python?',
        options: ['Nothing', 'Comments', 'Code blocks', 'Variables'],
        answerIndex: 2
      }
    ],
    createdAt: Date.now()
  },
  {
    title: 'Data Structures Overview',
    durationMinutes: 18,
    tags: ['algorithms', 'intermediate'],
    content: `Understand common data structures and their applications.

Data structures organize and store data efficiently. Topics include:
- Arrays and linked lists
- Stacks and queues
- Trees and graphs
- Hash tables

Choosing the right data structure is crucial for performance optimization.`,
    quiz: [
      {
        question: 'Which data structure uses LIFO (Last In First Out)?',
        options: ['Queue', 'Stack', 'Array', 'Tree'],
        answerIndex: 1
      },
      {
        question: 'What is the average time complexity of searching in a hash table?',
        options: ['O(n)', 'O(log n)', 'O(1)', 'O(n²)'],
        answerIndex: 2
      }
    ],
    createdAt: Date.now()
  },
  {
    title: 'Web Development with Flutter',
    durationMinutes: 12,
    tags: ['flutter', 'web', 'mobile'],
    content: `Build cross-platform apps with Flutter.

Flutter enables building beautiful apps for mobile, web, and desktop from a single codebase:
- Widget-based UI framework
- Hot reload for fast development
- Rich ecosystem of packages
- Native performance

Flutter uses Dart programming language and offers extensive customization.`,
    quiz: [
      {
        question: 'What language does Flutter use?',
        options: ['JavaScript', 'Dart', 'Python', 'Java'],
        answerIndex: 1
      },
      {
        question: 'Flutter uses which type of UI components?',
        options: ['Widgets', 'Components', 'Elements', 'Views'],
        answerIndex: 0
      }
    ],
    createdAt: Date.now()
  }
];

async function seed() {
  console.log('Seeding lessons...');
  for (const lesson of sampleLessons) {
    const docRef = await db.collection('lessons').add(lesson);
    console.log(`Added lesson: ${lesson.title} (ID: ${docRef.id})`);
  }
  console.log('Seeding complete!');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});

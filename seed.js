const { MongoClient } = require('mongodb');
require('dotenv').config();

const mongoUri = process.env.MONGODB_URI;

// 10 lessons with 5 spaces each
const lessons = [
  { id: '1', subject: 'Mathematics', location: 'Hendon', price: 100, spaces: 5, icon: 'fas fa-calculator' },
  { id: '2', subject: 'English Literature', location: 'Colindale', price: 80, spaces: 5, icon: 'fas fa-book' },
  { id: '3', subject: 'Science', location: 'Brent Cross', price: 90, spaces: 5, icon: 'fas fa-flask' },
  { id: '4', subject: 'Art & Design', location: 'Golders Green', price: 95, spaces: 5, icon: 'fas fa-palette' },
  { id: '5', subject: 'Music', location: 'Hendon', price: 85, spaces: 5, icon: 'fas fa-music' },
  { id: '6', subject: 'Drama', location: 'Colindale', price: 75, spaces: 5, icon: 'fas fa-theater-masks' },
  { id: '7', subject: 'Sports', location: 'Brent Cross', price: 70, spaces: 5, icon: 'fas fa-futbol' },
  { id: '8', subject: 'Computer Science', location: 'Golders Green', price: 110, spaces: 5, icon: 'fas fa-laptop-code' },
  { id: '9', subject: 'History', location: 'Hendon', price: 85, spaces: 5, icon: 'fas fa-landmark' },
  { id: '10', subject: 'Geography', location: 'Colindale', price: 80, spaces: 5, icon: 'fas fa-globe-europe' }
];

async function seed() {
  console.log('Connecting to MongoDB...');
  
  const client = new MongoClient(mongoUri);
  
  try {
    await client.connect();
    const db = client.db('afterschool');
    
    await db.collection('lessons').deleteMany({});
    console.log('Cleared existing lessons');
    
    const result = await db.collection('lessons').insertMany(lessons);
    console.log(`Inserted ${result.insertedCount} lessons`);
    
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);
    
    if (!collectionNames.includes('orders')) {
      await db.createCollection('orders');
      console.log('Created orders collection');
    }
    
    console.log('\nDatabase seeded successfully');
    
  } catch (error) {
    console.error('Seed error:', error.message);
  } finally {
    await client.close();
  }
}

seed();

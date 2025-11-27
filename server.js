const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// logger middleware - logs all requests to console
const loggerMiddleware = (req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path} - IP: ${req.ip}`);
  next();
};

app.use(loggerMiddleware);

// static file middleware - serves lesson images
app.use('/images', express.static(path.join(__dirname, 'images')));

app.use('/images', (req, res) => {
  res.status(404).json({ error: 'Image not found' });
});

// mongodb connection
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/afterschool';
let db;

async function connectToMongoDB() {
  try {
    const client = new MongoClient(mongoUri);
    await client.connect();
    db = client.db('afterschool');
    console.log('Connected to MongoDB successfully');
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
  }
}

connectToMongoDB();

// check db connection before routes
const checkDbConnection = (req, res, next) => {
  if (!db) {
    return res.status(503).json({ error: 'Database not connected' });
  }
  next();
};

// root route
app.get('/', (req, res) => {
  res.json({ message: 'After School Classes API', version: '1.0.0' });
});

// health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok', database: db ? 'connected' : 'disconnected' });
});

// get /lessons - returns all lessons
app.get('/lessons', checkDbConnection, async (req, res) => {
  try {
    const lessons = await db.collection('lessons').find({}).toArray();
    res.json(lessons);
  } catch (error) {
    console.error('Error fetching lessons:', error);
    res.status(500).json({ error: 'Failed to fetch lessons' });
  }
});

// get /search - search lessons by query
app.get('/search', checkDbConnection, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.json([]);
    }

    const searchQuery = q.toLowerCase();
    const lessons = await db.collection('lessons').find({}).toArray();
    
    const filteredLessons = lessons.filter(lesson => {
      return (
        lesson.subject.toLowerCase().includes(searchQuery) ||
        lesson.location.toLowerCase().includes(searchQuery) ||
        lesson.price.toString().includes(searchQuery) ||
        lesson.spaces.toString().includes(searchQuery)
      );
    });

    res.json(filteredLessons);
  } catch (error) {
    console.error('Error searching lessons:', error);
    res.status(500).json({ error: 'Failed to search lessons' });
  }
});

// post /orders - creates new order
app.post('/orders', checkDbConnection, async (req, res) => {
  try {
    const { name, phone, lessons } = req.body;
    
    if (!name || !phone || !lessons || lessons.length === 0) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const order = {
      name,
      phone,
      lessonIds: lessons.map(l => l.id),
      spaces: lessons.reduce((total, l) => total + l.quantity, 0),
      createdAt: new Date()
    };

    const result = await db.collection('orders').insertOne(order);

    res.status(201).json({ 
      message: 'Order created successfully', 
      orderId: result.insertedId 
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// put /lessons/:id - updates lesson attributes
app.put('/lessons/:id', checkDbConnection, async (req, res) => {
  try {
    const { id } = req.params;
    const { updateType, decrementBy, ...updates } = req.body;
    let updateQuery = null;

    if (updateType === 'decrement') {
      const amount = Number(decrementBy);
      if (!amount || amount <= 0) {
        return res.status(400).json({ error: 'Invalid decrement value' });
      }
      updateQuery = { $inc: { spaces: -Math.abs(amount) } };
    } else if (Object.keys(updates).length > 0) {
      updateQuery = { $set: updates };
    } else {
      return res.status(400).json({ error: 'No valid update fields provided' });
    }

    const result = await db.collection('lessons').updateOne(
      { id },
      updateQuery
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    res.json({ message: 'Lesson updated successfully' });
  } catch (error) {
    console.error('Error updating lesson:', error);
    res.status(500).json({ error: 'Failed to update lesson' });
  }
});

// post /auth/register - register new user
app.post('/auth/register', checkDbConnection, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const existingUser = await db.collection('users').findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const user = {
      name,
      email,
      password,
      createdAt: new Date()
    };

    const result = await db.collection('users').insertOne(user);

    res.status(201).json({
      message: 'Registration successful',
      user: {
        id: result.insertedId,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Error registering user:', error);
    res.status(500).json({ message: 'Registration failed' });
  }
});

// post /auth/login - login user
app.post('/auth/login', checkDbConnection, async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await db.collection('users').findOne({ email, password });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Error logging in:', error);
    res.status(500).json({ message: 'Login failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

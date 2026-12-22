import mongoose from 'mongoose';

const DB_NAME = 'docspace';

export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MongoDB connection URI is missing. Set MONGODB_URI in server/.env.');
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    dbName: DB_NAME,
    autoIndex: true,
    serverSelectionTimeoutMS: 10000,
  });

  return conn;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDBStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

const mongoose = require('mongoose');

async function connectMongoDB() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    console.warn('[MongoDB Atlas] MONGODB_URI no definida. Configúrala en las variables de entorno para persistencia en MongoDB Atlas.');
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log('[MongoDB Atlas] Conectado correctamente mediante Mongoose.');
    return true;
  } catch (err) {
    console.error('[MongoDB Atlas] Error de conexión:', err.message);
    return false;
  }
}

module.exports = { connectMongoDB };

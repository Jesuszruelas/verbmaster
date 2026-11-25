const mongoose = require('mongoose');

const aiMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'bot'], required: true },
    text: { type: String, required: true, maxlength: 1200 },
    followups: { type: [String], default: [] },
    suggestedVerb: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const aiConversationSchema = new mongoose.Schema(
  {
    usuarioId: { type: Number, required: true, unique: true, index: true },
    userName: { type: String, default: '' },
    messages: { type: [aiMessageSchema], default: [] },
    updatedAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 180 },
  },
  {
    collection: 'ai_conversations',
    versionKey: false,
  }
);

module.exports = mongoose.model('AiConversation', aiConversationSchema);

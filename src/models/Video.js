import mongoose from 'mongoose';
const { Schema, Types } = mongoose;

const videoSchema = new Schema({
  _id: {
    type: Schema.Types.ObjectId,
    default: () => new Types.ObjectId()
  },
  videoId: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  thumbnails: {
    type: Schema.Types.Mixed,
    required: true
  },
  channelTitle: {
    type: String,
    required: true
  },
  channelId: {
    type: String,
    required: true
  },
  channelLogo: {
    type: String,
    default: ''
  },
  publishedAt: {
    type: Date,
    required: true
  },
  duration: {
    type: String,
    default: 'PT0S'
  },
  viewCount: {
    type: Number,
    default: 0
  },
  likeCount: {
    type: Number,
    default: 0
  },
  commentCount: {
    type: Number,
    default: 0
  },
  tags: [String],
  categoryId: String,
  defaultLanguage: String,
  defaultAudioLanguage: String,
  statistics: {
    viewCount: Number,
    likeCount: Number,
    favoriteCount: Number,
    commentCount: Number
  },
  player: {
    embedHtml: String
  },
  processed: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

videoSchema.index({ channelId: 1 });
videoSchema.index({ publishedAt: -1 });
videoSchema.index({ 'statistics.viewCount': -1 });

const Video = mongoose.model('Video', videoSchema);
export default Video;
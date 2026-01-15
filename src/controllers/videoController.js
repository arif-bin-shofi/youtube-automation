import VideoProcessor from '../services/videoProcessor.js';
import * as validators from '../utils/validators.js';
import Video from '../models/Video.js';
import mongoose from 'mongoose';

export const videoController = {

  async processSingleVideo(req, res) {
    try {
      const { error, value } = validators.videoUrlSchema.validate(req.body);

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const video = await VideoProcessor.processSingleVideo(value.url);

      res.status(200).json({
        success: true,
        message: 'Video processed successfully',
        data: video
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error processing video'
      });
    }
  },

  async processBulkVideos(req, res) {
    try {
      const { error, value } = validators.bulkUrlsSchema.validate(req.body);

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const results = await VideoProcessor.processBulkVideos(value.urls);

      res.status(200).json({
        success: true,
        message: 'Bulk processing completed',
        data: {
          total: value.urls.length,
          success: results.success.length,
          failed: results.failed.length,
          details: results
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error processing bulk videos'
      });
    }
  },

  async processPlaylist(req, res) {
    try {
      const { error, value } = validators.videoUrlSchema.validate(req.body);

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const results = await VideoProcessor.processPlaylist(value.url);

      res.status(200).json({
        success: true,
        message: 'Playlist processed successfully',
        data: results
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error processing playlist'
      });
    }
  },

  async processChannel(req, res) {
    try {
      const { error, value } = validators.videoUrlSchema.validate(req.body);

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const maxVideos = parseInt(req.query.max) || 50;
      const results = await VideoProcessor.processChannel(value.url, maxVideos);

      res.status(200).json({
        success: true,
        message: 'Channel processed successfully',
        data: results
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error processing channel'
      });
    }
  },

  async getAllVideos(req, res) {
    try {
      const { error, value } = validators.paginationSchema.validate(req.query);

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const skip = (value.page - 1) * value.limit;
      const sortOrder = value.order === 'asc' ? 1 : -1;

      const videos = await Video.find()
        .skip(skip)
        .limit(value.limit)
        .sort({ [value.sortBy]: sortOrder });

      const total = await Video.countDocuments();

      res.status(200).json({
        success: true,
        data: {
          videos,
          pagination: {
            page: value.page,
            limit: value.limit,
            total,
            pages: Math.ceil(total / value.limit)
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error fetching videos'
      });
    }
  },

  async searchVideos(req, res) {
    try {
      const { error, value } = validators.searchSchema.validate(req.query);

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const skip = (value.page - 1) * value.limit;

      const videos = await Video.find({
        $or: [
          { title: { $regex: value.query, $options: 'i' } },
          { description: { $regex: value.query, $options: 'i' } },
          { channelTitle: { $regex: value.query, $options: 'i' } }
        ]
      })
        .skip(skip)
        .limit(value.limit)
        .sort({ publishedAt: -1 });

      const total = await Video.countDocuments({
        $or: [
          { title: { $regex: value.query, $options: 'i' } },
          { description: { $regex: value.query, $options: 'i' } },
          { channelTitle: { $regex: value.query, $options: 'i' } }
        ]
      });

      res.status(200).json({
        success: true,
        data: {
          videos,
          pagination: {
            page: value.page,
            limit: value.limit,
            total,
            pages: Math.ceil(total / value.limit)
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error searching videos'
      });
    }
  },

  async getVideoById(req, res) {
    try {
      const { id } = req.params;

      const video = await Video.findOne({ videoId: id });

      if (!video) {
        return res.status(404).json({
          success: false,
          message: 'Video not found'
        });
      }

      res.status(200).json({
        success: true,
        data: video
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error fetching video'
      });
    }
  },

  async updateStatistics(req, res) {
    try {
      const { id } = req.params;

      const updatedVideo = await VideoProcessor.updateVideoStatistics(id);

      if (!updatedVideo) {
        return res.status(404).json({
          success: false,
          message: 'Video not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Statistics updated successfully',
        data: updatedVideo
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error updating statistics'
      });
    }
  },

  async bulkUpdateStatistics(req, res) {
    try {
      const { videoIds } = req.body;

      if (!Array.isArray(videoIds) || videoIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Array of video IDs is required'
        });
      }

      const results = await VideoProcessor.bulkUpdateStatistics(videoIds);

      res.status(200).json({
        success: true,
        message: 'Bulk statistics update completed',
        data: results
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error updating bulk statistics'
      });
    }
  },

  async updateChannelLogo(req, res) {
    try {
      const { error, value } = validators.channelLogoSchema.validate(req.body);
      const { id } = req.params;

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const video = await Video.findOneAndUpdate(
        { videoId: id },
        { channelLogo: value.channelLogo },
        { new: true, runValidators: true }
      );

      if (!video) {
        return res.status(404).json({
          success: false,
          message: 'Video not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Channel logo updated successfully',
        data: video
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error updating channel logo'
      });
    }
  },

  async bulkUpdateChannelLogos(req, res) {
    try {
      const { error, value } = validators.bulkChannelLogoUpdatesSchema.validate(req.body);

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const results = {
        success: [],
        failed: []
      };

      for (const update of value.updates) {
        try {
          const video = await Video.findOneAndUpdate(
            { videoId: update.videoId },
            { channelLogo: update.channelLogo },
            { new: true }
          );

          if (video) {
            results.success.push({
              videoId: update.videoId,
              channelLogo: update.channelLogo
            });
          } else {
            results.failed.push({
              videoId: update.videoId,
              error: 'Video not found'
            });
          }
        } catch (error) {
          results.failed.push({
            videoId: update.videoId,
            error: error.message
          });
        }
      }

      res.status(200).json({
        success: true,
        message: 'Bulk channel logo update completed',
        data: results
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error updating channel logos'
      });
    }
  },

  async getVideosByChannel(req, res) {
    try {
      const { channelId } = req.params;
      const { error, value } = validators.paginationSchema.validate(req.query);

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const skip = (value.page - 1) * value.limit;

      const videos = await Video.find({ channelId })
        .skip(skip)
        .limit(value.limit)
        .sort({ publishedAt: -1 })
        .select('videoId title thumbnails viewCount likeCount publishedAt channelLogo');

      const totalVideos = await Video.countDocuments({ channelId });

      const channelVideo = await Video.findOne({ channelId })
        .select('channelTitle channelId channelLogo');

      res.status(200).json({
        success: true,
        data: {
          channel: channelVideo ? {
            title: channelVideo.channelTitle,
            id: channelVideo.channelId,
            logo: channelVideo.channelLogo
          } : null,
          videos,
          pagination: {
            page: value.page,
            limit: value.limit,
            total: totalVideos,
            pages: Math.ceil(totalVideos / value.limit)
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error fetching channel videos'
      });
    }
  },

  async getChannels(req, res) {
    try {
      const { error, value } = validators.paginationSchema.validate(req.query);

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const skip = (value.page - 1) * value.limit;
      const sortOrder = value.order === 'asc' ? 1 : -1;

      const channels = await Video.aggregate([
        {
          $group: {
            _id: {
              channelTitle: '$channelTitle',
              channelId: '$channelId',
              channelLogo: '$channelLogo'
            },
            videoCount: { $sum: 1 },
            totalViews: { $sum: '$viewCount' },
            totalLikes: { $sum: '$likeCount' },
            lastUpload: { $max: '$publishedAt' }
          }
        },
        {
          $project: {
            _id: 0,
            channelTitle: '$_id.channelTitle',
            channelId: '$_id.channelId',
            channelLogo: '$_id.channelLogo',
            videoCount: 1,
            totalViews: 1,
            totalLikes: 1,
            lastUpload: 1
          }
        },
        { $sort: { [value.sortBy]: sortOrder } },
        { $skip: skip },
        { $limit: value.limit }
      ]);

      const total = await Video.aggregate([
        {
          $group: {
            _id: '$channelId'
          }
        },
        {
          $count: 'total'
        }
      ]);

      const totalChannels = total[0]?.total || 0;

      res.status(200).json({
        success: true,
        data: {
          channels,
          pagination: {
            page: value.page,
            limit: value.limit,
            total: totalChannels,
            pages: Math.ceil(totalChannels / value.limit)
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error fetching channels'
      });
    }
  },

  async getChannelInfo(req, res) {
    try {
      const { channelId } = req.params;

      const channelData = await Video.aggregate([
        { $match: { channelId } },
        {
          $group: {
            _id: null,
            channelTitle: { $first: '$channelTitle' },
            channelLogo: { $first: '$channelLogo' },
            videoCount: { $sum: 1 },
            totalViews: { $sum: '$viewCount' },
            totalLikes: { $sum: '$likeCount' },
            totalComments: { $sum: '$commentCount' },
            firstUpload: { $min: '$publishedAt' },
            lastUpload: { $max: '$publishedAt' }
          }
        },
        {
          $project: {
            _id: 0,
            channelId,
            channelTitle: 1,
            channelLogo: 1,
            videoCount: 1,
            totalViews: 1,
            totalLikes: 1,
            totalComments: 1,
            firstUpload: 1,
            lastUpload: 1
          }
        }
      ]);

      if (channelData.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Channel not found'
        });
      }

      const topVideos = await Video.find({ channelId })
        .sort({ viewCount: -1 })
        .limit(5)
        .select('videoId title viewCount likeCount publishedAt thumbnails');

      res.status(200).json({
        success: true,
        data: {
          ...channelData[0],
          topVideos
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error fetching channel info'
      });
    }
  },

  async getStatistics(req, res) {
    try {
      const totalVideos = await Video.countDocuments();

      const [totalViews, totalLikes] = await Promise.all([
        Video.aggregate([
          { $group: { _id: null, total: { $sum: '$viewCount' } } }
        ]),
        Video.aggregate([
          { $group: { _id: null, total: { $sum: '$likeCount' } } }
        ])
      ]);

      const topVideos = await Video.find()
        .sort({ viewCount: -1 })
        .limit(10)
        .select('videoId title viewCount likeCount channelTitle channelLogo thumbnails.default.url publishedAt');

      const channelStats = await Video.aggregate([
        {
          $group: {
            _id: {
              channelTitle: '$channelTitle',
              channelId: '$channelId',
              channelLogo: '$channelLogo'
            },
            videoCount: { $sum: 1 },
            totalViews: { $sum: '$viewCount' },
            totalLikes: { $sum: '$likeCount' }
          }
        },
        {
          $project: {
            _id: 0,
            channelTitle: '$_id.channelTitle',
            channelId: '$_id.channelId',
            channelLogo: '$_id.channelLogo',
            videoCount: 1,
            totalViews: 1,
            totalLikes: 1
          }
        },
        { $sort: { totalViews: -1 } },
        { $limit: 10 }
      ]);

      res.status(200).json({
        success: true,
        data: {
          totalVideos,
          totalViews: totalViews[0]?.total || 0,
          totalLikes: totalLikes[0]?.total || 0,
          topVideos,
          topChannels: channelStats
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error fetching statistics'
      });
    }
  },

  async deleteVideo(req, res) {
    try {
      const { id } = req.params;
      let result;

      // Check if the ID is a valid MongoDB ObjectId
      if (mongoose.Types.ObjectId.isValid(id)) {
        // If it's an ObjectId, delete by _id
        result = await Video.findByIdAndDelete(id);
      } else {
        // If it's not an ObjectId, assume it's a videoId (YouTube ID)
        result = await Video.findOneAndDelete({ videoId: id });
      }

      if (!result) {
        return res.status(404).json({
          success: false,
          message: 'Video not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Video deleted successfully',
        data: {
          deletedId: id,
          videoId: result.videoId,
          title: result.title,
          channelTitle: result.channelTitle
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error deleting video'
      });
    }
  },

  async deleteVideosByChannel(req, res) {
    try {
      const { channelId } = req.params;

      const result = await Video.deleteMany({ channelId });

      res.status(200).json({
        success: true,
        message: `Deleted ${result.deletedCount} videos from channel`,
        data: result
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error deleting channel videos'
      });
    }
  },

  async syncChannelLogos(req, res) {
    try {
      const { channelId } = req.params;
      const { logoUrl } = req.body;

      if (!logoUrl) {
        return res.status(400).json({
          success: false,
          message: 'Logo URL is required'
        });
      }

      const result = await Video.updateMany(
        { channelId, channelLogo: { $ne: logoUrl } },
        { channelLogo: logoUrl }
      );

      res.status(200).json({
        success: true,
        message: 'Channel logos synced successfully',
        data: {
          updatedCount: result.modifiedCount,
          matchedCount: result.matchedCount
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error syncing channel logos'
      });
    }
  },

  async getVideosWithoutChannelLogo(req, res) {
    try {
      const { error, value } = validators.paginationSchema.validate(req.query);

      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message
        });
      }

      const skip = (value.page - 1) * value.limit;

      const videos = await Video.find({
        $or: [
          { channelLogo: '' },
          { channelLogo: { $exists: false } },
          { channelLogo: null }
        ]
      })
        .skip(skip)
        .limit(value.limit)
        .select('videoId title channelTitle channelId publishedAt thumbnails.default.url');

      const total = await Video.countDocuments({
        $or: [
          { channelLogo: '' },
          { channelLogo: { $exists: false } },
          { channelLogo: null }
        ]
      });

      res.status(200).json({
        success: true,
        data: {
          videos,
          pagination: {
            page: value.page,
            limit: value.limit,
            total,
            pages: Math.ceil(total / value.limit)
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error fetching videos without logo'
      });
    }
  },

  async updateMissingChannelLogos(req, res) {
    try {
      const batchSize = parseInt(req.query.batchSize) || 20;

      const result = await VideoProcessor.updateMissingChannelLogos(batchSize);

      res.status(200).json({
        success: true,
        message: 'Missing channel logos updated successfully',
        data: result
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error updating missing channel logos'
      });
    }
  },

  async enrichVideoData(req, res) {
    try {
      const { id } = req.params;

      const video = await VideoProcessor.enrichVideoData(id);

      res.status(200).json({
        success: true,
        message: 'Video data enriched successfully',
        data: video
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error enriching video data'
      });
    }
  },

  async createOrUpdateVideo(req, res) {
    try {
      const { videoId, ...videoData } = req.body;

      if (!videoId) {
        return res.status(400).json({
          success: false,
          message: 'Video ID is required'
        });
      }

      const video = await Video.findOneAndUpdate(
        { videoId },
        videoData,
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      res.status(200).json({
        success: true,
        message: 'Video created/updated successfully',
        data: video
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error creating/updating video'
      });
    }
  },

  async getVideosByIds(req, res) {
    try {
      const { videoIds } = req.body;

      if (!Array.isArray(videoIds) || videoIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Array of video IDs is required'
        });
      }

      const videos = await Video.find({ videoId: { $in: videoIds } });

      res.status(200).json({
        success: true,
        data: videos
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message || 'Error fetching videos'
      });
    }
  }
};
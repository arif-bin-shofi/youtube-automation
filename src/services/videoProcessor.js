import YouTubeService from './youtubeService.js';
import Video from '../models/Video.js';
import { URL } from 'url';

class VideoProcessor {
  constructor() {
    this.batchSize = 10;
    this.delayBetweenRequests = 1000;
  }

  async fetchChannelLogo(channelId) {
    try {
      if (!channelId) {
        console.log('No channel ID provided for logo fetch');
        return '';
      }

      const channelDetails = await YouTubeService.getChannelDetails(channelId);

      if (channelDetails.snippet?.thumbnails) {
        const thumbnails = channelDetails.snippet.thumbnails;

        return thumbnails.high?.url ||
          thumbnails.medium?.url ||
          thumbnails.default?.url ||
          '';
      }

      return '';
    } catch (error) {
      console.error(`Error fetching channel logo for ${channelId}:`, error.message);
      return '';
    }
  }

  async processSingleVideo(url) {
    try {
      const videoId = YouTubeService.extractVideoId(url);

      if (!videoId) {
        throw new Error('Invalid YouTube URL');
      }

      const existingVideo = await Video.findOne({ videoId });
      if (existingVideo) {
        console.log(`Video ${videoId} already exists in database`);

        if (!existingVideo.channelLogo) {
          const channelLogo = await this.fetchChannelLogo(existingVideo.channelId);
          if (channelLogo) {
            existingVideo.channelLogo = channelLogo;
            await existingVideo.save();
            console.log(`✅ Channel logo added to existing video ${videoId}`);
          }
        }

        return existingVideo;
      }

      const videoDetails = await YouTubeService.getVideoDetails(videoId);

      if (videoDetails.channelId) {
        const channelLogo = await this.fetchChannelLogo(videoDetails.channelId);
        videoDetails.channelLogo = channelLogo;
      }

      const video = new Video(videoDetails);
      await video.save();

      console.log(`✅ Video ${videoId} saved successfully`);
      return video;
    } catch (error) {
      console.error(`❌ Error processing video ${url}:`, error.message);
      throw error;
    }
  }

  async processBulkVideos(urls, batchSize = this.batchSize) {
    const results = {
      success: [],
      failed: [],
      skipped: []
    };

    for (let i = 0; i < urls.length; i += batchSize) {
      const batch = urls.slice(i, i + batchSize);
      const batchPromises = batch.map(async (url, index) => {
        try {
          await new Promise(resolve =>
            setTimeout(resolve, this.delayBetweenRequests * index)
          );

          const result = await this.processSingleVideo(url);
          return { url, success: true, data: result };
        } catch (error) {
          return { url, success: false, error: error.message };
        }
      });

      const batchResults = await Promise.all(batchPromises);

      batchResults.forEach(result => {
        if (result.success) {
          results.success.push(result);
        } else {
          results.failed.push(result);
        }
      });

      console.log(`Processed batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(urls.length / batchSize)}`);
    }

    return results;
  }

  async processPlaylist(playlistUrl) {
    try {
      const playlistId = YouTubeService.extractPlaylistId(playlistUrl);

      if (!playlistId) {
        throw new Error('Invalid playlist URL');
      }

      const playlistItems = await YouTubeService.getPlaylistItems(playlistId);
      const videoUrls = playlistItems.map(item =>
        `https://www.youtube.com/watch?v=${item.contentDetails.videoId}`
      );

      return await this.processBulkVideos(videoUrls);
    } catch (error) {
      console.error('Error processing playlist:', error.message);
      throw error;
    }
  }

  async processChannel(channelUrl, maxVideos = 50) {
    try {
      const channelId = YouTubeService.extractChannelId(channelUrl);

      if (!channelId) {
        throw new Error('Invalid channel URL');
      }

      const channelDetails = await YouTubeService.getChannelDetails(channelId);

      const channelLogo = channelDetails.snippet?.thumbnails?.high?.url ||
        channelDetails.snippet?.thumbnails?.medium?.url ||
        channelDetails.snippet?.thumbnails?.default?.url ||
        '';

      const uploadsPlaylistId = channelDetails.contentDetails.relatedPlaylists.uploads;

      if (!uploadsPlaylistId) {
        throw new Error('Could not find uploads playlist');
      }

      const playlistUrl = `https://www.youtube.com/playlist?list=${uploadsPlaylistId}`;
      const results = await this.processPlaylist(playlistUrl);

      if (channelLogo) {
        await this.syncChannelLogos(channelId, channelLogo);
        console.log(`✅ Channel logo synced for ${channelDetails.snippet?.title || channelId}`);
      }

      return {
        channel: {
          id: channelId,
          title: channelDetails.snippet?.title,
          description: channelDetails.snippet?.description,
          logo: channelLogo,
          publishedAt: channelDetails.snippet?.publishedAt
        },
        processingResults: results
      };
    } catch (error) {
      console.error('Error processing channel:', error.message);
      throw error;
    }
  }

  async getAllVideos(page = 1, limit = 20, sortBy = 'publishedAt', order = 'desc') {
    try {
      const skip = (page - 1) * limit;
      const sortOrder = order === 'desc' ? -1 : 1;

      const videos = await Video.find()
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean();

      const total = await Video.countDocuments();

      return {
        videos,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('Error fetching videos:', error.message);
      throw error;
    }
  }

  async searchVideosInDB(query, page = 1, limit = 20) {
    try {
      const skip = (page - 1) * limit;

      const videos = await Video.find({
        $or: [
          { title: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { channelTitle: { $regex: query, $options: 'i' } }
        ]
      })
        .skip(skip)
        .limit(limit)
        .lean();

      const total = await Video.countDocuments({
        $or: [
          { title: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { channelTitle: { $regex: query, $options: 'i' } }
        ]
      });

      return {
        videos,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('Error searching videos:', error.message);
      throw error;
    }
  }

  async updateVideoStatistics(videoId) {
    try {
      const videoDetails = await YouTubeService.getVideoDetails(videoId);

      const updateData = {
        viewCount: videoDetails.viewCount,
        likeCount: videoDetails.likeCount,
        commentCount: videoDetails.commentCount,
        statistics: videoDetails.statistics
      };

      if (!updateData.channelLogo && videoDetails.channelId) {
        const channelLogo = await this.fetchChannelLogo(videoDetails.channelId);
        if (channelLogo) {
          updateData.channelLogo = channelLogo;
        }
      }

      const updatedVideo = await Video.findOneAndUpdate(
        { videoId },
        updateData,
        { new: true }
      );

      console.log(`✅ Statistics updated for video ${videoId}`);
      return updatedVideo;
    } catch (error) {
      console.error(`❌ Error updating statistics for video ${videoId}:`, error.message);
      throw error;
    }
  }

  async bulkUpdateStatistics(videoIds) {
    const results = {
      success: [],
      failed: []
    };

    for (const videoId of videoIds) {
      try {
        const updatedVideo = await this.updateVideoStatistics(videoId);
        results.success.push({ videoId, data: updatedVideo });
      } catch (error) {
        results.failed.push({ videoId, error: error.message });
      }

      await new Promise(resolve => setTimeout(resolve, this.delayBetweenRequests));
    }

    return results;
  }

  async syncChannelLogos(channelId, logoUrl) {
    try {
      const result = await Video.updateMany(
        { channelId, channelLogo: { $ne: logoUrl } },
        { channelLogo: logoUrl }
      );

      console.log(`✅ Synced channel logos for ${result.modifiedCount} videos`);
      return {
        modifiedCount: result.modifiedCount,
        matchedCount: result.matchedCount
      };
    } catch (error) {
      console.error(`❌ Error syncing channel logos for ${channelId}:`, error.message);
      throw error;
    }
  }

  async updateMissingChannelLogos(batchSize = 20) {
    try {
      let page = 1;
      let totalUpdated = 0;
      let hasMore = true;

      console.log('🔄 Starting channel logo update for videos without logos...');

      while (hasMore) {
        const skip = (page - 1) * batchSize;

        const videos = await Video.find({
          $or: [
            { channelLogo: '' },
            { channelLogo: { $exists: false } },
            { channelLogo: null }
          ]
        })
          .skip(skip)
          .limit(batchSize)
          .select('videoId channelId channelLogo');

        if (videos.length === 0) {
          hasMore = false;
          break;
        }

        for (const video of videos) {
          try {
            if (video.channelId) {
              const channelLogo = await this.fetchChannelLogo(video.channelId);
              if (channelLogo) {
                video.channelLogo = channelLogo;
                await video.save();
                totalUpdated++;
                console.log(`✅ Added logo for video ${video.videoId}`);
              } else {
                console.log(`⚠️ No logo found for channel ${video.channelId}`);
              }
            }
          } catch (error) {
            console.error(`❌ Error updating logo for video ${video.videoId}:`, error.message);
          }

          await new Promise(resolve => setTimeout(resolve, 500));
        }

        console.log(`Processed page ${page}, updated ${totalUpdated} logos so far`);
        page++;
      }

      console.log(`✅ Completed. Updated ${totalUpdated} videos with channel logos`);
      return { totalUpdated };
    } catch (error) {
      console.error('❌ Error updating missing channel logos:', error.message);
      throw error;
    }
  }

  async getVideosWithoutChannelLogo(page = 1, limit = 20) {
    try {
      const skip = (page - 1) * limit;

      const videos = await Video.find({
        $or: [
          { channelLogo: '' },
          { channelLogo: { $exists: false } },
          { channelLogo: null }
        ]
      })
        .skip(skip)
        .limit(limit)
        .select('videoId title channelTitle channelId publishedAt thumbnails.default.url')
        .lean();

      const total = await Video.countDocuments({
        $or: [
          { channelLogo: '' },
          { channelLogo: { $exists: false } },
          { channelLogo: null }
        ]
      });

      return {
        videos,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('Error fetching videos without channel logo:', error.message);
      throw error;
    }
  }

  async enrichVideoData(videoId) {
    try {
      const video = await Video.findOne({ videoId });
      if (!video) {
        throw new Error('Video not found');
      }

      const channelLogo = await this.fetchChannelLogo(video.channelId);
      if (channelLogo && video.channelLogo !== channelLogo) {
        video.channelLogo = channelLogo;
        await video.save();
        console.log(`✅ Enriched video ${videoId} with channel logo`);
      }

      return video;
    } catch (error) {
      console.error(`❌ Error enriching video data for ${videoId}:`, error.message);
      throw error;
    }
  }
}

export default new VideoProcessor();
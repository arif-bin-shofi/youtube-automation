import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

class YouTubeService {
  constructor() {
    this.apiKey = process.env.YOUTUBE_API_KEY;
    this.baseUrl = process.env.YOUTUBE_API_URL;
  }

  extractVideoId(url) {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
      /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    return null;
  }

  extractPlaylistId(url) {
    const pattern = /(?:youtube\.com\/playlist\?list=|youtube\.com\/watch\?.*list=)([a-zA-Z0-9_-]{34})/;
    const match = url.match(pattern);
    return match ? match[1] : null;
  }

  extractChannelId(url) {
    const patterns = [
      /youtube\.com\/channel\/([a-zA-Z0-9_-]{24})/,
      /youtube\.com\/c\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/user\/([a-zA-Z0-9_-]+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    return null;
  }

  async getVideoDetails(videoId) {
    try {
      const response = await axios.get(`${this.baseUrl}/videos`, {
        params: {
          part: 'snippet,contentDetails,statistics,status,player,recordingDetails,liveStreamingDetails,topicDetails,localizations',
          id: videoId,
          key: this.apiKey
        }
      });

      if (response.data.items.length === 0) {
        throw new Error('Video not found');
      }

      const video = response.data.items[0];

      return {
        videoId: video.id,
        title: video.snippet.title,
        description: video.snippet.description,
        thumbnails: video.snippet.thumbnails,
        channelTitle: video.snippet.channelTitle,
        channelId: video.snippet.channelId,
        publishedAt: video.snippet.publishedAt,
        duration: video.contentDetails?.duration || 'PT0S',
        viewCount: parseInt(video.statistics?.viewCount || 0),
        likeCount: parseInt(video.statistics?.likeCount || 0),
        commentCount: parseInt(video.statistics?.commentCount || 0),
        tags: video.snippet.tags || [],
        categoryId: video.snippet.categoryId,
        defaultLanguage: video.snippet.defaultLanguage,
        defaultAudioLanguage: video.snippet.defaultAudioLanguage,
        contentDetails: {
          dimension: video.contentDetails?.dimension,
          definition: video.contentDetails?.definition,
          caption: video.contentDetails?.caption === 'true',
          licensedContent: video.contentDetails?.licensedContent,
          contentRating: video.contentDetails?.contentRating,
          projection: video.contentDetails?.projection
        },
        statistics: {
          viewCount: parseInt(video.statistics?.viewCount || 0),
          likeCount: parseInt(video.statistics?.likeCount || 0),
          dislikeCount: parseInt(video.statistics?.dislikeCount || 0),
          favoriteCount: parseInt(video.statistics?.favoriteCount || 0),
          commentCount: parseInt(video.statistics?.commentCount || 0)
        },
        player: {
          embedHtml: video.player?.embedHtml
        },
        topicDetails: {
          topicCategories: video.topicDetails?.topicCategories || []
        },
        recordingDetails: video.recordingDetails || {},
        liveStreamingDetails: video.liveStreamingDetails || {},
        status: {
          uploadStatus: video.status?.uploadStatus,
          privacyStatus: video.status?.privacyStatus,
          license: video.status?.license,
          embeddable: video.status?.embeddable,
          publicStatsViewable: video.status?.publicStatsViewable,
          madeForKids: video.status?.madeForKids
        },
        localizations: video.localizations || {}
      };
    } catch (error) {
      console.error('Error fetching video details:', error.message);
      throw error;
    }
  }

  async getPlaylistItems(playlistId, maxResults = 50) {
    try {
      const response = await axios.get(`${this.baseUrl}/playlistItems`, {
        params: {
          part: 'snippet,contentDetails',
          playlistId: playlistId,
          maxResults: maxResults,
          key: this.apiKey
        }
      });

      return response.data.items;
    } catch (error) {
      console.error('Error fetching playlist items:', error.message);
      throw error;
    }
  }

  async getChannelDetails(channelId) {
    try {
      const response = await axios.get(`${this.baseUrl}/channels`, {
        params: {
          part: 'snippet,statistics,contentDetails,brandingSettings',
          id: channelId,
          key: this.apiKey
        }
      });

      return response.data.items[0];
    } catch (error) {
      console.error('Error fetching channel details:', error.message);
      throw error;
    }
  }

  async searchVideos(query, maxResults = 10) {
    try {
      const response = await axios.get(`${this.baseUrl}/search`, {
        params: {
          part: 'snippet',
          q: query,
          type: 'video',
          maxResults: maxResults,
          key: this.apiKey
        }
      });

      return response.data.items;
    } catch (error) {
      console.error('Error searching videos:', error.message);
      throw error;
    }
  }

  async getVideoComments(videoId, maxResults = 20) {
    try {
      const response = await axios.get(`${this.baseUrl}/commentThreads`, {
        params: {
          part: 'snippet',
          videoId: videoId,
          maxResults: maxResults,
          key: this.apiKey
        }
      });

      return response.data.items;
    } catch (error) {
      console.error('Error fetching comments:', error.message);
      throw error;
    }
  }
}

export default new YouTubeService();
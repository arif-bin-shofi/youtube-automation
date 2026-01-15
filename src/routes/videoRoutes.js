import express from 'express';
import { videoController } from '../controllers/videoController.js';
import { apiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(apiLimiter);

router.post('/process', videoController.processSingleVideo);

router.post('/process/bulk', videoController.processBulkVideos);

router.post('/process/playlist', videoController.processPlaylist);

router.post('/process/channel', videoController.processChannel);

router.get('/videos', videoController.getAllVideos);

router.get('/search', videoController.searchVideos);

router.get('/videos/:id', videoController.getVideoById);

router.put('/videos/:id/statistics', videoController.updateStatistics);

router.put('/statistics/bulk', videoController.bulkUpdateStatistics);

router.get('/statistics', videoController.getStatistics);

router.delete('/videos/:id', videoController.deleteVideo);

export default router;
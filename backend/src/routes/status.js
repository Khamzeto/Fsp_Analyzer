const express = require('express');
const router = express.Router();

/**
 * GET /api/status
 * Get system status and health information
 */
router.get('/', (req, res) => {
  try {
    const status = {
      system: {
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage(),
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
      },
      services: {
        entropyCollector: 'operational',
        entropyProcessor: 'operational',
        rngCore: 'operational',
        statisticalAnalyzer: 'operational',
        history: 'operational',
        verification: 'operational',
      },
      performance: {
        responseTime: Date.now(),
        activeConnections: 0, // Would be tracked in production
        requestsPerMinute: 0, // Would be tracked in production
        errorRate: 0, // Would be tracked in production
      },
      capabilities: {
        entropySources: [
          'microphone',
          'camera',
          'mouse',
          'keyboard',
          'system',
          'network',
        ],
        statisticalTests: [
          'monobit',
          'frequency',
          'runs',
          'approximate-entropy',
          'chi-square',
          'longest-run',
          'matrix-rank',
          'discrete-fourier',
        ],
        outputFormats: ['binary', 'integer', 'float', 'range'],
        exportFormats: ['json', 'csv', 'txt', 'binary', 'base64'],
      },
      limits: {
        maxDataSize: 10 * 1024 * 1024, // 10MB
        maxEntropyCollection: 100 * 1024 * 1024, // 100MB
        maxConcurrentGenerations: 10,
        maxHistoryRecords: 1000,
      },
    };

    res.json({
      success: true,
      data: status,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/status/health
 * Simple health check endpoint
 */
router.get('/health', (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: {
        used: process.memoryUsage().heapUsed,
        total: process.memoryUsage().heapTotal,
        percentage:
          (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100,
      },
    };

    res.json(health);
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/status/metrics
 * Get detailed system metrics
 */
router.get('/metrics', (req, res) => {
  try {
    const metrics = {
      system: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        cpu: process.cpuUsage(),
        loadAverage: process.platform === 'linux' ? require('os').loadavg() : null,
      },
      process: {
        pid: process.pid,
        ppid: process.ppid,
        title: process.title,
        argv: process.argv,
        execPath: process.execPath,
        version: process.version,
      },
      environment: {
        nodeEnv: process.env.NODE_ENV || 'development',
        port: process.env.PORT || 8000,
        platform: process.platform,
        arch: process.arch,
      },
      timestamp: new Date().toISOString(),
    };

    res.json({
      success: true,
      data: metrics,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Metrics error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/status/version
 * Get version information
 */
router.get('/version', (req, res) => {
  try {
    const version = {
      application: {
        name: 'Entropy RNG Platform',
        version: '1.0.0',
        description:
          'Advanced random number generation platform with entropy collection and statistical analysis',
      },
      node: {
        version: process.version,
        platform: process.platform,
        arch: process.arch,
      },
      dependencies: {
        express: require('express/package.json').version,
        crypto: 'built-in',
        ws: require('ws/package.json').version,
      },
      timestamp: new Date().toISOString(),
    };

    res.json({
      success: true,
      data: version,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Version check error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

module.exports = router;

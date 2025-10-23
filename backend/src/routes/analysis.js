const express = require('express');
const router = express.Router();
const StatisticalAnalyzer = require('../modules/StatisticalAnalyzer');

// Initialize analyzer
const analyzer = new StatisticalAnalyzer();

/**
 * POST /api/analyze
 * Analyze random data using statistical tests
 */
router.post('/', async (req, res) => {
  try {
    const {
      data,
      tests = ['monobit', 'frequency', 'runs', 'approximate-entropy', 'chi-square'],
      significanceLevel = 0.01,
      blockSize = 1000,
      compareWithReference = true,
    } = req.body;

    if (!data || data.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No data provided for analysis',
      });
    }

    console.log('Starting statistical analysis with tests:', tests);

    const config = {
      tests,
      significanceLevel: parseFloat(significanceLevel),
      blockSize: parseInt(blockSize),
      compareWithReference,
    };

    const result = await analyzer.analyze(data, config);

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Statistical analysis error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/analyze/quick
 * Quick analysis with basic tests only
 */
router.post('/quick', async (req, res) => {
  try {
    const { data } = req.body;

    if (!data || data.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No data provided for analysis',
      });
    }

    const config = {
      tests: ['monobit', 'frequency', 'runs'],
      significanceLevel: 0.01,
      compareWithReference: false,
    };

    const result = await analyzer.analyze(data, config);

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Quick analysis error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/analyze/comprehensive
 * Comprehensive analysis with all available tests
 */
router.post('/comprehensive', async (req, res) => {
  try {
    const { data, significanceLevel = 0.01 } = req.body;

    if (!data || data.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No data provided for analysis',
      });
    }

    const config = {
      tests: [
        'monobit',
        'frequency',
        'runs',
        'approximate-entropy',
        'chi-square',
        'longest-run',
        'matrix-rank',
        'discrete-fourier',
      ],
      significanceLevel: parseFloat(significanceLevel),
      blockSize: 1000,
      compareWithReference: true,
    };

    const result = await analyzer.analyze(data, config);

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Comprehensive analysis error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/analyze/tests
 * Get list of available statistical tests
 */
router.get('/tests', (req, res) => {
  try {
    const availableTests = [
      {
        name: 'Monobit Test',
        id: 'monobit',
        description: 'Tests the proportion of zeros and ones in the sequence',
        complexity: 'low',
        timeEstimate: '< 1s',
      },
      {
        name: 'Frequency Test',
        id: 'frequency',
        description: 'Tests the proportion of ones in blocks of the sequence',
        complexity: 'low',
        timeEstimate: '< 1s',
      },
      {
        name: 'Runs Test',
        id: 'runs',
        description: 'Tests the total number of runs in the sequence',
        complexity: 'low',
        timeEstimate: '< 1s',
      },
      {
        name: 'Approximate Entropy Test',
        id: 'approximate-entropy',
        description: 'Tests the frequency of all possible overlapping m-bit patterns',
        complexity: 'medium',
        timeEstimate: '1-5s',
      },
      {
        name: 'Chi-Square Test',
        id: 'chi-square',
        description: 'Tests the goodness of fit to expected distribution',
        complexity: 'low',
        timeEstimate: '< 1s',
      },
      {
        name: 'Longest Run Test',
        id: 'longest-run',
        description: 'Tests the longest run of ones within blocks',
        complexity: 'medium',
        timeEstimate: '1-3s',
      },
      {
        name: 'Matrix Rank Test',
        id: 'matrix-rank',
        description: 'Tests the rank of disjoint sub-matrices',
        complexity: 'high',
        timeEstimate: '5-15s',
      },
      {
        name: 'Discrete Fourier Transform Test',
        id: 'discrete-fourier',
        description: 'Tests for periodic features in the sequence',
        complexity: 'high',
        timeEstimate: '3-10s',
      },
    ];

    res.json({
      success: true,
      data: availableTests,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Get tests error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/analyze/compare
 * Compare two datasets
 */
router.post('/compare', async (req, res) => {
  try {
    const { dataset1, dataset2, tests = ['monobit', 'frequency', 'runs'] } = req.body;

    if (!dataset1 || !dataset2) {
      return res.status(400).json({
        success: false,
        error: 'Both datasets are required for comparison',
      });
    }

    const config = {
      tests,
      significanceLevel: 0.01,
      compareWithReference: false,
    };

    const [result1, result2] = await Promise.all([
      analyzer.analyze(dataset1, config),
      analyzer.analyze(dataset2, config),
    ]);

    const comparison = {
      dataset1: {
        entropy: result1.entropy,
        overallScore: result1.overallScore,
        tests: result1.tests,
      },
      dataset2: {
        entropy: result2.entropy,
        overallScore: result2.overallScore,
        tests: result2.tests,
      },
      differences: this.calculateDifferences(result1, result2),
    };

    res.json({
      success: true,
      data: comparison,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Compare analysis error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * Calculate differences between two analysis results
 */
function calculateDifferences(result1, result2) {
  const differences = {};

  for (const testName of Object.keys(result1.tests)) {
    const test1 = result1.tests[testName];
    const test2 = result2.tests[testName];

    if (test1 && test2) {
      differences[testName] = {
        pValueDiff: Math.abs(test1.pValue - test2.pValue),
        statusDiff: test1.status !== test2.status,
        betterDataset: test1.pValue > test2.pValue ? 'dataset1' : 'dataset2',
      };
    }
  }

  return differences;
}

/**
 * GET /api/analyze/status
 * Get analysis system status
 */
router.get('/status', (req, res) => {
  try {
    const status = {
      analyzer: {
        availableTests: 8,
        referenceGenerators: 3,
        maxDataSize: 10000000, // 10MB
        supportedFormats: ['binary', 'hex', 'base64', 'array'],
      },
      system: {
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        nodeVersion: process.version,
      },
    };

    res.json({
      success: true,
      data: status,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Analysis status error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

module.exports = router;

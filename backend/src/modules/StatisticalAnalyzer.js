const crypto = require('crypto');

class StatisticalAnalyzer {
  constructor() {
    this.testResults = new Map();
    this.referenceGenerators = {
      'mersenne-twister': this.generateMersenneTwister,
      'linear-congruential': this.generateLinearCongruential,
      'crypto-random': this.generateCryptoRandom,
    };
  }

  /**
   * Analyze random data using comprehensive statistical tests
   * @param {Array|Buffer} data - Data to analyze
   * @param {Object} config - Analysis configuration
   */
  async analyze(data, config = {}) {
    const {
      tests = ['monobit', 'frequency', 'runs', 'approximate-entropy', 'chi-square'],
      significanceLevel = 0.01,
      blockSize = 1000,
      compareWithReference = true,
    } = config;

    if (!data || data.length === 0) {
      throw new Error('No data provided for analysis');
    }

    // Convert data to binary if needed
    const binaryData = this.convertToBinary(data);

    const results = {
      dataLength: binaryData.length,
      entropy: this.calculateEntropy(binaryData),
      tests: {},
      overallScore: 0,
      recommendations: [],
      timestamp: new Date().toISOString(),
    };

    // Run requested tests
    for (const testName of tests) {
      try {
        const testResult = await this.runTest(testName, binaryData, {
          significanceLevel,
          blockSize,
        });
        results.tests[testName] = testResult;
      } catch (error) {
        results.tests[testName] = {
          name: testName,
          status: 'error',
          pValue: null,
          error: error.message,
        };
      }
    }

    // Calculate overall score
    results.overallScore = this.calculateOverallScore(results.tests);

    // Generate recommendations
    results.recommendations = this.generateRecommendations(results.tests);

    // Compare with reference generators if requested
    if (compareWithReference) {
      results.referenceComparison = await this.compareWithReferenceGenerators(binaryData);
    }

    return results;
  }

  /**
   * Convert data to binary representation
   */
  convertToBinary(data) {
    if (Array.isArray(data)) {
      // Assume it's already binary if array
      return data.map(bit => (bit === 1 ? 1 : 0));
    }

    if (Buffer.isBuffer(data)) {
      const binary = [];
      for (let i = 0; i < data.length; i++) {
        const byte = data[i];
        for (let j = 7; j >= 0; j--) {
          binary.push((byte >> j) & 1);
        }
      }
      return binary;
    }

    if (typeof data === 'string') {
      const buffer = Buffer.from(data, 'hex');
      return this.convertToBinary(buffer);
    }

    throw new Error('Unsupported data type for binary conversion');
  }

  /**
   * Run a specific statistical test
   */
  async runTest(testName, data, config) {
    switch (testName) {
      case 'monobit':
        return this.monobitTest(data);
      case 'frequency':
        return this.frequencyTest(data);
      case 'runs':
        return this.runsTest(data);
      case 'approximate-entropy':
        return this.approximateEntropyTest(data, config.blockSize);
      case 'chi-square':
        return this.chiSquareTest(data);
      case 'longest-run':
        return this.longestRunTest(data);
      case 'matrix-rank':
        return this.matrixRankTest(data);
      case 'discrete-fourier':
        return this.discreteFourierTransformTest(data);
      default:
        throw new Error(`Unknown test: ${testName}`);
    }
  }

  /**
   * Monobit Test - Tests the proportion of zeros and ones
   */
  monobitTest(data) {
    const n = data.length;
    const ones = data.reduce((sum, bit) => sum + bit, 0);
    const zeros = n - ones;

    const s = Math.abs(ones - zeros);
    const pValue = this.erfc(s / Math.sqrt(2 * n));

    return {
      name: 'Monobit Test',
      test: 'monobit',
      pValue: pValue,
      status: pValue >= 0.01 ? 'pass' : 'fail',
      statistic: s,
      ones: ones,
      zeros: zeros,
      description: 'Tests the proportion of zeros and ones in the sequence',
    };
  }

  /**
   * Frequency Test - Tests the proportion of ones in blocks
   */
  frequencyTest(data, blockSize = 128) {
    const n = data.length;
    const numBlocks = Math.floor(n / blockSize);

    if (numBlocks < 1) {
      return {
        name: 'Frequency Test',
        test: 'frequency',
        pValue: null,
        status: 'insufficient_data',
        description: 'Not enough data for frequency test',
      };
    }

    const proportions = [];
    for (let i = 0; i < numBlocks; i++) {
      const block = data.slice(i * blockSize, (i + 1) * blockSize);
      const ones = block.reduce((sum, bit) => sum + bit, 0);
      proportions.push(ones / blockSize);
    }

    const chiSquare =
      4 * blockSize * proportions.reduce((sum, p) => sum + Math.pow(p - 0.5, 2), 0);
    const pValue = this.chiSquareCDF(chiSquare, numBlocks - 1);

    return {
      name: 'Frequency Test',
      test: 'frequency',
      pValue: pValue,
      status: pValue >= 0.01 ? 'pass' : 'fail',
      statistic: chiSquare,
      blockSize: blockSize,
      numBlocks: numBlocks,
      description: 'Tests the proportion of ones in blocks of the sequence',
    };
  }

  /**
   * Runs Test - Tests the total number of runs
   */
  runsTest(data) {
    const n = data.length;
    const ones = data.reduce((sum, bit) => sum + bit, 0);
    const zeros = n - ones;

    if (Math.abs(ones - zeros) > 2 * Math.sqrt(n)) {
      return {
        name: 'Runs Test',
        test: 'runs',
        pValue: 0,
        status: 'fail',
        description: 'Sequence fails frequency test prerequisite',
      };
    }

    let runs = 1;
    for (let i = 1; i < n; i++) {
      if (data[i] !== data[i - 1]) {
        runs++;
      }
    }

    const expectedRuns = (2 * ones * zeros) / n + 1;
    const variance = (2 * ones * zeros * (2 * ones * zeros - n)) / (n * n * (n - 1));
    const z = (runs - expectedRuns) / Math.sqrt(variance);
    const pValue = 2 * (1 - this.normalCDF(Math.abs(z)));

    return {
      name: 'Runs Test',
      test: 'runs',
      pValue: pValue,
      status: pValue >= 0.01 ? 'pass' : 'fail',
      statistic: z,
      runs: runs,
      expectedRuns: expectedRuns,
      description: 'Tests the total number of runs in the sequence',
    };
  }

  /**
   * Approximate Entropy Test
   */
  approximateEntropyTest(data, blockSize = 10) {
    const n = data.length;
    const m = blockSize;

    if (n < m) {
      return {
        name: 'Approximate Entropy Test',
        test: 'approximate-entropy',
        pValue: null,
        status: 'insufficient_data',
        description: 'Not enough data for approximate entropy test',
      };
    }

    const phi = this.calculateApproximateEntropy(data, m);
    const phiNext = this.calculateApproximateEntropy(data, m + 1);
    const apEn = phi - phiNext;

    const chiSquare = 2 * n * (Math.log(2) - apEn);
    const pValue = this.chiSquareCDF(chiSquare, 1);

    return {
      name: 'Approximate Entropy Test',
      test: 'approximate-entropy',
      pValue: pValue,
      status: pValue >= 0.01 ? 'pass' : 'fail',
      statistic: chiSquare,
      approximateEntropy: apEn,
      blockSize: m,
      description: 'Tests the frequency of all possible overlapping m-bit patterns',
    };
  }

  /**
   * Calculate approximate entropy
   */
  calculateApproximateEntropy(data, m) {
    const n = data.length;
    const patterns = new Map();

    for (let i = 0; i <= n - m; i++) {
      const pattern = data.slice(i, i + m).join('');
      patterns.set(pattern, (patterns.get(pattern) || 0) + 1);
    }

    let phi = 0;
    for (const count of patterns.values()) {
      const probability = count / (n - m + 1);
      phi += probability * Math.log(probability);
    }

    return phi;
  }

  /**
   * Chi-Square Test
   */
  chiSquareTest(data) {
    const n = data.length;
    const expected = n / 2;
    const observed = data.reduce((sum, bit) => sum + bit, 0);

    const chiSquare =
      Math.pow(observed - expected, 2) / expected +
      Math.pow(n - observed - expected, 2) / expected;

    const pValue = this.chiSquareCDF(chiSquare, 1);

    return {
      name: 'Chi-Square Test',
      test: 'chi-square',
      pValue: pValue,
      status: pValue >= 0.01 ? 'pass' : 'fail',
      statistic: chiSquare,
      observed: observed,
      expected: expected,
      description: 'Tests the goodness of fit to expected distribution',
    };
  }

  /**
   * Longest Run Test
   */
  longestRunTest(data) {
    const n = data.length;
    const blockSize = Math.floor(Math.log2(n));
    const numBlocks = Math.floor(n / blockSize);

    if (numBlocks < 1) {
      return {
        name: 'Longest Run Test',
        test: 'longest-run',
        pValue: null,
        status: 'insufficient_data',
        description: 'Not enough data for longest run test',
      };
    }

    const longestRuns = [];
    for (let i = 0; i < numBlocks; i++) {
      const block = data.slice(i * blockSize, (i + 1) * blockSize);
      let currentRun = 1;
      let maxRun = 1;

      for (let j = 1; j < block.length; j++) {
        if (block[j] === block[j - 1]) {
          currentRun++;
          maxRun = Math.max(maxRun, currentRun);
        } else {
          currentRun = 1;
        }
      }

      longestRuns.push(maxRun);
    }

    // Expected values for different block sizes
    const expectedValues = {
      8: [1, 2, 3, 4],
      128: [4, 5, 6, 7, 8, 9],
      1000: [10, 11, 12, 13, 14, 15, 16],
    };

    const expected = expectedValues[blockSize] || [4, 5, 6, 7, 8, 9];
    const observed = new Array(expected.length + 1).fill(0);

    for (const run of longestRuns) {
      const index = Math.min(run, expected.length);
      observed[index]++;
    }

    let chiSquare = 0;
    for (let i = 0; i < expected.length; i++) {
      const expectedCount = numBlocks * 0.25; // Simplified expected distribution
      chiSquare += Math.pow(observed[i] - expectedCount, 2) / expectedCount;
    }

    const pValue = this.chiSquareCDF(chiSquare, expected.length - 1);

    return {
      name: 'Longest Run Test',
      test: 'longest-run',
      pValue: pValue,
      status: pValue >= 0.01 ? 'pass' : 'fail',
      statistic: chiSquare,
      blockSize: blockSize,
      numBlocks: numBlocks,
      description: 'Tests the longest run of ones within blocks',
    };
  }

  /**
   * Matrix Rank Test
   */
  matrixRankTest(data) {
    const n = data.length;
    const matrixSize = Math.floor(Math.sqrt(n));

    if (matrixSize < 2) {
      return {
        name: 'Matrix Rank Test',
        test: 'matrix-rank',
        pValue: null,
        status: 'insufficient_data',
        description: 'Not enough data for matrix rank test',
      };
    }

    const numMatrices = Math.floor(n / (matrixSize * matrixSize));
    const ranks = [];

    for (let i = 0; i < numMatrices; i++) {
      const matrix = [];
      const startIndex = i * matrixSize * matrixSize;

      for (let row = 0; row < matrixSize; row++) {
        const matrixRow = [];
        for (let col = 0; col < matrixSize; col++) {
          const index = startIndex + row * matrixSize + col;
          matrixRow.push(data[index]);
        }
        matrix.push(matrixRow);
      }

      const rank = this.calculateMatrixRank(matrix);
      ranks.push(rank);
    }

    // Expected distribution for matrix ranks
    const expectedRanks = {
      2: [1, 2],
      3: [2, 3],
      4: [3, 4],
      5: [4, 5],
    };

    const expected = expectedRanks[matrixSize] || [matrixSize - 1, matrixSize];
    const observed = new Array(expected.length).fill(0);

    for (const rank of ranks) {
      const index = expected.indexOf(rank);
      if (index >= 0) observed[index]++;
    }

    let chiSquare = 0;
    for (let i = 0; i < expected.length; i++) {
      const expectedCount = numMatrices * 0.5; // Simplified
      chiSquare += Math.pow(observed[i] - expectedCount, 2) / expectedCount;
    }

    const pValue = this.chiSquareCDF(chiSquare, expected.length - 1);

    return {
      name: 'Matrix Rank Test',
      test: 'matrix-rank',
      pValue: pValue,
      status: pValue >= 0.01 ? 'pass' : 'fail',
      statistic: chiSquare,
      matrixSize: matrixSize,
      numMatrices: numMatrices,
      description: 'Tests the rank of disjoint sub-matrices',
    };
  }

  /**
   * Calculate matrix rank using Gaussian elimination
   */
  calculateMatrixRank(matrix) {
    const rows = matrix.length;
    const cols = matrix[0].length;
    let rank = 0;

    const tempMatrix = matrix.map(row => [...row]);

    for (let col = 0; col < cols && rank < rows; col++) {
      let pivot = -1;
      for (let row = rank; row < rows; row++) {
        if (tempMatrix[row][col] === 1) {
          pivot = row;
          break;
        }
      }

      if (pivot !== -1) {
        if (pivot !== rank) {
          [tempMatrix[pivot], tempMatrix[rank]] = [tempMatrix[rank], tempMatrix[pivot]];
        }

        for (let row = 0; row < rows; row++) {
          if (row !== rank && tempMatrix[row][col] === 1) {
            for (let c = 0; c < cols; c++) {
              tempMatrix[row][c] = (tempMatrix[row][c] + tempMatrix[rank][c]) % 2;
            }
          }
        }

        rank++;
      }
    }

    return rank;
  }

  /**
   * Discrete Fourier Transform Test
   */
  discreteFourierTransformTest(data) {
    const n = data.length;
    const binaryData = data.map(bit => (bit === 1 ? 1 : -1));

    // Simple DFT implementation
    const dft = this.simpleDFT(binaryData);
    const magnitudes = dft
      .slice(0, Math.floor(n / 2))
      .map(complex =>
        Math.sqrt(complex.real * complex.real + complex.imag * complex.imag)
      );

    const threshold = Math.sqrt(Math.log(1 / 0.05) * n);
    const peaks = magnitudes.filter(mag => mag < threshold).length;
    const expectedPeaks = 0.95 * Math.floor(n / 2);

    const pValue = this.normalCDF(
      (peaks - expectedPeaks) / Math.sqrt(0.95 * 0.05 * Math.floor(n / 2))
    );

    return {
      name: 'Discrete Fourier Transform Test',
      test: 'discrete-fourier',
      pValue: pValue,
      status: pValue >= 0.01 ? 'pass' : 'fail',
      statistic: peaks,
      expectedPeaks: expectedPeaks,
      threshold: threshold,
      description: 'Tests for periodic features in the sequence',
    };
  }

  /**
   * Simple DFT implementation
   */
  simpleDFT(data) {
    const n = data.length;
    const dft = [];

    for (let k = 0; k < n; k++) {
      let real = 0;
      let imag = 0;

      for (let t = 0; t < n; t++) {
        const angle = (-2 * Math.PI * k * t) / n;
        real += data[t] * Math.cos(angle);
        imag += data[t] * Math.sin(angle);
      }

      dft.push({ real, imag });
    }

    return dft;
  }

  /**
   * Calculate Shannon entropy
   */
  calculateEntropy(data) {
    const frequency = {};
    const length = data.length;

    for (const bit of data) {
      frequency[bit] = (frequency[bit] || 0) + 1;
    }

    let entropy = 0;
    for (const count of Object.values(frequency)) {
      const probability = count / length;
      entropy -= probability * Math.log2(probability);
    }

    return entropy;
  }

  /**
   * Calculate overall score from test results
   */
  calculateOverallScore(testResults) {
    const tests = Object.values(testResults);
    const passedTests = tests.filter(test => test.status === 'pass').length;
    const totalTests = tests.length;

    return {
      score: (passedTests / totalTests) * 100,
      passedTests: passedTests,
      totalTests: totalTests,
      grade: this.getGrade(passedTests / totalTests),
    };
  }

  /**
   * Get grade based on test performance
   */
  getGrade(score) {
    if (score >= 0.9) return 'A';
    if (score >= 0.8) return 'B';
    if (score >= 0.7) return 'C';
    if (score >= 0.6) return 'D';
    return 'F';
  }

  /**
   * Generate recommendations based on test results
   */
  generateRecommendations(testResults) {
    const recommendations = [];

    for (const [testName, result] of Object.entries(testResults)) {
      if (result.status === 'fail') {
        switch (testName) {
          case 'monobit':
            recommendations.push('Consider collecting more entropy from diverse sources');
            break;
          case 'frequency':
            recommendations.push('Check for bias in entropy collection process');
            break;
          case 'runs':
            recommendations.push('Ensure proper mixing of entropy sources');
            break;
          case 'approximate-entropy':
            recommendations.push('Increase entropy collection duration');
            break;
        }
      }
    }

    if (recommendations.length === 0) {
      recommendations.push(
        'All tests passed! The random data appears to be of high quality.'
      );
    }

    return recommendations;
  }

  /**
   * Compare with reference generators
   */
  async compareWithReferenceGenerators(data) {
    const comparison = {};

    for (const [name, generator] of Object.entries(this.referenceGenerators)) {
      try {
        const referenceData = generator(data.length);
        const referenceAnalysis = await this.analyze(referenceData, {
          tests: ['monobit', 'frequency', 'runs'],
        });
        comparison[name] = {
          entropy: referenceAnalysis.entropy,
          overallScore: referenceAnalysis.overallScore.score,
        };
      } catch (error) {
        comparison[name] = { error: error.message };
      }
    }

    return comparison;
  }

  /**
   * Generate reference data using Mersenne Twister
   */
  generateMersenneTwister(length) {
    const data = [];
    for (let i = 0; i < length; i++) {
      data.push(Math.random() > 0.5 ? 1 : 0);
    }
    return data;
  }

  /**
   * Generate reference data using Linear Congruential Generator
   */
  generateLinearCongruential(length) {
    const data = [];
    let seed = Date.now();
    const a = 1664525;
    const c = 1013904223;
    const m = Math.pow(2, 32);

    for (let i = 0; i < length; i++) {
      seed = (a * seed + c) % m;
      data.push(seed > m / 2 ? 1 : 0);
    }
    return data;
  }

  /**
   * Generate reference data using crypto.randomBytes
   */
  generateCryptoRandom(length) {
    const data = [];
    const bytes = crypto.randomBytes(Math.ceil(length / 8));

    for (let i = 0; i < length; i++) {
      const byteIndex = Math.floor(i / 8);
      const bitIndex = i % 8;
      const bit = (bytes[byteIndex] >> (7 - bitIndex)) & 1;
      data.push(bit);
    }
    return data;
  }

  // Mathematical helper functions
  erfc(x) {
    return 1 - this.normalCDF(x * Math.sqrt(2));
  }

  normalCDF(x) {
    return 0.5 * (1 + this.erf(x / Math.sqrt(2)));
  }

  erf(x) {
    const a1 = 0.254829592;
    const a2 = -0.284496736;
    const a3 = 1.421413741;
    const a4 = -1.453152027;
    const a5 = 1.061405429;
    const p = 0.3275911;

    const sign = x >= 0 ? 1 : -1;
    x = Math.abs(x);

    const t = 1.0 / (1.0 + p * x);
    const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

    return sign * y;
  }

  chiSquareCDF(chiSquare, degreesOfFreedom) {
    // Simplified chi-square CDF approximation
    if (degreesOfFreedom === 1) {
      return 1 - this.normalCDF(Math.sqrt(chiSquare));
    }

    // For other degrees of freedom, use approximation
    const z =
      (Math.pow(chiSquare / degreesOfFreedom, 1 / 3) - (1 - 2 / (9 * degreesOfFreedom))) /
      Math.sqrt(2 / (9 * degreesOfFreedom));
    return 1 - this.normalCDF(z);
  }
}

module.exports = StatisticalAnalyzer;

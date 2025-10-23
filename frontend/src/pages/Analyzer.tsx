import React, { useState } from 'react';
import { BarChart3, FileText, Upload, Activity } from 'lucide-react';
import toast from 'react-hot-toast';

const Analyzer: React.FC = () => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const [inputData, setInputData] = useState<string>('');

  // Анализ частот (улучшенный)
  const analyzeFrequency = (data: number[]) => {
    const ones = data.filter(bit => bit === 1).length;
    const zeros = data.length - ones;
    const ratio = ones / data.length;
    const expected = 0.5;
    const deviation = Math.abs(ratio - expected);

    // Статистический тест хи-квадрат для проверки равномерности
    const chiSquare =
      (ones - data.length * 0.5) ** 2 / (data.length * 0.5) +
      (zeros - data.length * 0.5) ** 2 / (data.length * 0.5);

    // Критическое значение для 1 степени свободы (95% доверительный интервал)
    const criticalValue = 3.84;
    const isUniform = chiSquare < criticalValue;

    return {
      name: 'Анализ частот',
      score: Math.max(0, 100 - deviation * 200),
      details: {
        'Количество единиц': ones,
        'Количество нулей': zeros,
        'Соотношение единиц': `${(ratio * 100).toFixed(2)}%`,
        'Отклонение от идеала': `${(deviation * 100).toFixed(2)}%`,
        'Хи-квадрат статистика': chiSquare.toFixed(4),
        Равномерность: isUniform ? 'Да' : 'Нет',
        Качество:
          deviation < 0.05
            ? 'Отличное'
            : deviation < 0.1
            ? 'Хорошее'
            : 'Требует улучшения',
      },
    };
  };

  // Анализ серий (улучшенный)
  const analyzeRuns = (data: number[]) => {
    let runs = 1;
    for (let i = 1; i < data.length; i++) {
      if (data[i] !== data[i - 1]) {
        runs++;
      }
    }

    const ones = data.filter(bit => bit === 1).length;
    const zeros = data.length - ones;
    const p1 = ones / data.length;
    const p0 = zeros / data.length;

    // Ожидаемое количество серий с учетом реальных пропорций
    const expectedRuns = 2 * p1 * p0 * data.length + 1;
    const variance = 2 * p1 * p0 * (2 * p1 * p0 * data.length - data.length + 1);
    const standardDeviation = Math.sqrt(Math.max(0, variance));

    // Z-статистика для нормального распределения
    const zScore = standardDeviation > 0 ? (runs - expectedRuns) / standardDeviation : 0;
    const isNormal = Math.abs(zScore) < 1.96; // 95% доверительный интервал

    return {
      name: 'Анализ серий',
      score: Math.max(0, 100 - Math.abs(zScore) * 10),
      details: {
        'Количество серий': runs,
        'Ожидаемое количество': expectedRuns.toFixed(2),
        'Z-статистика': zScore.toFixed(4),
        'Стандартное отклонение': standardDeviation.toFixed(2),
        Нормальность: isNormal ? 'Да' : 'Нет',
        Качество:
          Math.abs(zScore) < 1
            ? 'Отличное'
            : Math.abs(zScore) < 2
            ? 'Хорошее'
            : 'Требует улучшения',
      },
    };
  };

  // Анализ энтропии (улучшенный)
  const analyzeEntropy = (data: number[]) => {
    const ones = data.filter(bit => bit === 1).length;
    const zeros = data.length - ones;
    const p1 = ones / data.length;
    const p0 = zeros / data.length;

    let entropy = 0;
    if (p1 > 0) entropy -= p1 * Math.log2(p1);
    if (p0 > 0) entropy -= p0 * Math.log2(p0);

    const maxEntropy = 1.0;
    const score = (entropy / maxEntropy) * 100;

    // Дополнительный анализ: энтропия по блокам
    const blockSize = Math.min(8, Math.floor(data.length / 100));
    let blockEntropy = 0;
    let blockCount = 0;

    for (let i = 0; i < data.length - blockSize; i += blockSize) {
      const block = data.slice(i, i + blockSize);
      const blockOnes = block.filter(bit => bit === 1).length;
      const blockP1 = blockOnes / blockSize;
      const blockP0 = 1 - blockP1;

      let blockEnt = 0;
      if (blockP1 > 0) blockEnt -= blockP1 * Math.log2(blockP1);
      if (blockP0 > 0) blockEnt -= blockP0 * Math.log2(blockP0);

      blockEntropy += blockEnt;
      blockCount++;
    }

    const avgBlockEntropy = blockEntropy / blockCount;

    return {
      name: 'Анализ энтропии',
      score: Math.round(score),
      details: {
        Энтропия: entropy.toFixed(4),
        'Максимальная энтропия': maxEntropy.toFixed(4),
        'Средняя энтропия блоков': avgBlockEntropy.toFixed(4),
        'Размер блока': blockSize,
        'Количество блоков': blockCount,
        Качество: `${Math.round(score)}%`,
        Оценка:
          entropy > 0.9 ? 'Отличная' : entropy > 0.7 ? 'Хорошая' : 'Требует улучшения',
      },
    };
  };

  // Анализ паттернов (оптимизированный для больших данных)
  const analyzePatterns = (data: number[]) => {
    // Для больших данных используем выборку
    const sampleSize = Math.min(10000, data.length);
    const step = Math.max(1, Math.floor(data.length / sampleSize));
    const sample = [];

    for (let i = 0; i < data.length; i += step) {
      sample.push(data[i]);
    }

    let patterns = 0;
    const patternLength = 3;

    // Анализируем только выборку
    for (let i = 0; i < sample.length - patternLength; i++) {
      const pattern = sample.slice(i, i + patternLength);
      for (let j = i + 1; j < sample.length - patternLength; j++) {
        const otherPattern = sample.slice(j, j + patternLength);
        if (pattern.join('') === otherPattern.join('')) {
          patterns++;
        }
      }
    }

    const maxPossiblePatterns =
      ((sample.length - patternLength) * (sample.length - patternLength - 1)) / 2;
    const patternRatio = patterns / maxPossiblePatterns;
    const score = Math.max(0, 100 - patternRatio * 100);

    return {
      name: 'Анализ паттернов',
      score: Math.round(score),
      details: {
        'Найдено паттернов': patterns,
        'Максимум возможных': Math.round(maxPossiblePatterns),
        'Соотношение паттернов': `${(patternRatio * 100).toFixed(2)}%`,
        'Размер выборки': `${sample.length.toLocaleString()} из ${data.length.toLocaleString()}`,
        Качество:
          patternRatio < 0.1
            ? 'Отличное'
            : patternRatio < 0.3
            ? 'Хорошее'
            : 'Требует улучшения',
      },
    };
  };

  // Анализ переходов (улучшенный)
  const analyzeTransitions = (data: number[]) => {
    let transitions = 0;
    let zeroToOne = 0;
    let oneToZero = 0;

    for (let i = 1; i < data.length; i++) {
      if (data[i] !== data[i - 1]) {
        transitions++;
        if (data[i - 1] === 0 && data[i] === 1) zeroToOne++;
        if (data[i - 1] === 1 && data[i] === 0) oneToZero++;
      }
    }

    const transitionRatio = transitions / (data.length - 1);
    const expectedRatio = 0.5; // Ожидаемое соотношение для случайных данных
    const deviation = Math.abs(transitionRatio - expectedRatio);

    // Анализ симметрии переходов
    const symmetryRatio = Math.min(zeroToOne, oneToZero) / Math.max(zeroToOne, oneToZero);

    return {
      name: 'Анализ переходов',
      score: Math.round(100 - deviation * 200),
      details: {
        'Количество переходов': transitions,
        '0→1 переходы': zeroToOne,
        '1→0 переходы': oneToZero,
        'Соотношение переходов': `${(transitionRatio * 100).toFixed(2)}%`,
        'Симметрия переходов': symmetryRatio.toFixed(4),
        'Отклонение от идеала': `${(deviation * 100).toFixed(2)}%`,
        Качество:
          deviation < 0.1
            ? 'Отличное'
            : deviation < 0.2
            ? 'Хорошее'
            : 'Требует улучшения',
      },
    };
  };

  const handleAnalyze = async () => {
    if (!inputData.trim()) {
      toast.error('Пожалуйста, введите данные для анализа');
      return;
    }

    // Преобразуем строку в массив чисел
    const data = inputData
      .trim()
      .split('')
      .map(char => {
        if (char === '1') return 1;
        if (char === '0') return 0;
        return null;
      })
      .filter(bit => bit !== null) as number[];

    if (data.length === 0) {
      toast.error('Данные должны содержать только 0 и 1');
      return;
    }

    if (data.length < 100) {
      toast.error('Для качественного анализа нужно минимум 100 бит');
      return;
    }

    setIsAnalyzing(true);

    try {
      // Симуляция времени анализа
      await new Promise(resolve => setTimeout(resolve, 2000));

      const results = [
        analyzeFrequency(data),
        analyzeRuns(data),
        analyzeEntropy(data),
        analyzePatterns(data),
        analyzeTransitions(data),
      ];

      setAnalysisResults(results);
      toast.success('Анализ завершен!');
    } catch (error) {
      toast.error('Ошибка при анализе данных');
      console.error('Analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = e => {
        const content = e.target?.result as string;
        setInputData(content);
        toast.success('Файл загружен!');
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">
          <span className="gradient-text">Анализатор случайности</span>
          <span className="text-2xl ml-3">🔍</span>
        </h1>
        <p className="text-gray-300 max-w-2xl mx-auto">
          Комплексный анализ качества случайных данных с детальной статистикой и оценкой
          криптографической стойкости.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <span className="px-3 py-1 bg-blue-900/30 text-blue-300 rounded-full text-sm">
            📊 Анализ частот
          </span>
          <span className="px-3 py-1 bg-green-900/30 text-green-300 rounded-full text-sm">
            🔄 Анализ серий
          </span>
          <span className="px-3 py-1 bg-purple-900/30 text-purple-300 rounded-full text-sm">
            🔒 Анализ энтропии
          </span>
          <span className="px-3 py-1 bg-orange-900/30 text-orange-300 rounded-full text-sm">
            🎯 Анализ паттернов
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Ввод данных */}
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-xl font-semibold mb-4 flex items-center space-x-2">
              <FileText className="w-5 h-5" />
              <span>Ввод данных</span>
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Двоичные данные (только 0 и 1):
                </label>
                <textarea
                  value={inputData}
                  onChange={e => {
                    const value = e.target.value;
                    // Разрешаем только 0 и 1
                    const filteredValue = value.replace(/[^01]/g, '');
                    setInputData(filteredValue);
                  }}
                  onPaste={e => {
                    e.preventDefault();
                    toast.error('Вставка отключена. Вводите данные только вручную.');
                  }}
                  placeholder="Введите двоичные данные для анализа (только 0 и 1)..."
                  className="w-full h-32 p-3 bg-gray-800 border border-gray-600 rounded-lg text-gray-300 placeholder-gray-500 focus:border-purple-500 focus:outline-none"
                />
                <div className="text-xs text-gray-500 mt-1">
                  Введено символов: {inputData.length}
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="file"
                    accept=".txt,.bin"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="btn-secondary flex items-center space-x-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Загрузить файл</span>
                  </label>
                </label>
              </div>

              <button
                onClick={handleAnalyze}
                disabled={!inputData.trim() || isAnalyzing}
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {isAnalyzing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Анализ...</span>
                  </>
                ) : (
                  <>
                    <BarChart3 className="w-4 h-4" />
                    <span>Начать анализ</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Информация о требованиях */}
          <div className="card">
            <h3 className="text-xl font-semibold mb-4">Требования к данным</h3>
            <div className="space-y-2 text-sm text-gray-400">
              <div>• Минимум 100 бит для качественного анализа</div>
              <div>• Только символы 0 и 1</div>
              <div>• Рекомендуется 1000+ бит для точных результатов</div>
              <div>• Оптимизирован для больших файлов (миллионы бит)</div>
              <div>• Поддерживаются файлы .txt и .bin</div>
            </div>
          </div>
        </div>

        {/* Результаты анализа */}
        <div className="space-y-6">
          {analysisResults && (
            <div className="card">
              <h3 className="text-xl font-semibold mb-4 flex items-center space-x-2">
                <Activity className="w-5 h-5" />
                <span>Результаты анализа</span>
              </h3>

              <div className="space-y-4">
                {analysisResults.map((result: any, index: number) => (
                  <div
                    key={index}
                    className="bg-gray-800 border border-gray-600 rounded-xl p-4"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-gray-300">{result.name}</h4>
                      <div className="flex items-center space-x-2">
                        <span className="text-blue-400 font-semibold text-lg">
                          {result.score}%
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      {Object.entries(result.details).map(([key, value]) => (
                        <div key={key} className="flex justify-between">
                          <span className="text-gray-400">{key}:</span>
                          <span className="text-gray-300">{String(value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 bg-gray-800 rounded-lg">
                <h4 className="font-medium text-gray-300 mb-2">Общая оценка</h4>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Средний балл:</span>
                  <span className="text-xl font-bold text-blue-400">
                    {(() => {
                      const validScores = analysisResults.filter(
                        (test: any) => !isNaN(test.score)
                      );
                      const avgScore =
                        validScores.length > 0
                          ? validScores.reduce(
                              (sum: number, test: any) => sum + test.score,
                              0
                            ) / validScores.length
                          : 0;
                      return Math.round(avgScore);
                    })()}
                    %
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-gray-400">Размер данных:</span>
                  <span className="text-green-400 font-semibold">
                    {inputData.length} бит
                  </span>
                </div>
                <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                  <div className="text-sm text-gray-300">
                    <strong>Рекомендации:</strong>
                    <div className="mt-1 text-xs text-gray-400">
                      {(() => {
                        const validScores = analysisResults.filter(
                          (test: any) => !isNaN(test.score)
                        );
                        const avgScore =
                          validScores.length > 0
                            ? validScores.reduce(
                                (sum: number, test: any) => sum + test.score,
                                0
                              ) / validScores.length
                            : 0;
                        return avgScore > 80
                          ? '✅ Данные показывают хорошее качество случайности'
                          : '⚠️ Рекомендуется улучшить качество генерации случайных данных';
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Предварительный просмотр данных */}
          {inputData && (
            <div className="card">
              <h3 className="text-xl font-semibold mb-4">Предварительный просмотр</h3>
              <div className="bg-gray-900 p-4 rounded-lg font-mono text-sm overflow-x-auto border border-gray-700">
                <div className="text-gray-400 text-xs mb-2">Первые 100 символов:</div>
                <div className="text-green-400">
                  {inputData.slice(0, 100)}
                  {inputData.length > 100 && '...'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Analyzer;

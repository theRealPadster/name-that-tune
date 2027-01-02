import React from 'react';
import { TFunction } from 'i18next';
import {
  Chart as ChartJS,
  type ChartData,
  type ChartOptions,
  BarController,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Legend,
} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';

import { getLocalStorageDataFromKey } from '../Utils';
import { isStatsPaused, resetStats, setStatsPaused, stageToTime } from '../logic';
import { STATS_KEY } from '../constants';
import Button from '../components/Button';

import { SavedStats } from '../types/name-that-tune';

import styles from '../css/name-that-tune.module.scss';

ChartJS.register(
  // react-chartjs-2's <Bar> used to register this for us
  BarController,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Legend,
  ChartDataLabels,
);

function BarChart({ options, data }: {
  options: ChartOptions<'bar'>;
  data: ChartData<'bar'>;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (!canvasRef.current) {
      return;
    }

    const chart = new ChartJS(canvasRef.current, {
      type: 'bar',
      data,
      options,
    });

    return () => chart.destroy();
  }, [data, options]);

  return <canvas ref={canvasRef} />;
}

// ChartJS.defaults.color = '#fff';
// ChartJS.defaults.backgroundColor = '#fff';
// ChartJS.defaults.borderColor = '#fff';

class Stats extends React.Component<
  { t: TFunction },
  { paused: boolean; savedStats: SavedStats }
> {
  state = {
    paused: isStatsPaused(),
    savedStats: getLocalStorageDataFromKey(STATS_KEY, {}) as SavedStats,
  };

  constructor(props) {
    super(props);
  }

  handleTogglePause = () => {
    const paused = !this.state.paused;
    setStatsPaused(paused);
    this.setState({ paused });
  };

  handleResetStats = () => {
    resetStats();
    this.setState({ savedStats: {} });
  };

  render() {
    const { t } = this.props;
    // const labels = ['1s', '2s', '4s', '7s', '11s', '16s', '>16s', 'gave up'];
    const { paused, savedStats } = this.state;
    const parsedStats = Object.entries(savedStats)
      .reduce((accum, [key, value]) => {
        const stage = parseInt(key, 10);
        // I pass in -1 when saving if they gave up
        if (stage === -1) {
          accum[t('stats.gaveUp')] = value;
        } else if (stage > 5) { // >16s
          const longOnes = accum[t('stats.greaterThan16')] || 0;
          accum[t('stats.greaterThan16')] = longOnes + value;
        } else { // stage is 0-5, output seconds
          const time = stageToTime(stage);
          accum[t('stats.xSeconds', { count: time })] = value;
        }
        return accum;
      }, {} as { [key: string]: number });

    const chartData = {
      labels: Object.keys(parsedStats),
      datasets: [
        {
          label: 'Dataset 1',
          data: Object.values(parsedStats),
          backgroundColor: 'rgba(255, 99, 132, 0.5)',
        },
      ],
    };

    const chartOptions: ChartOptions<'bar'> = {
      responsive: true,
      indexAxis: 'y' as const,
      plugins: {
        // title: {
        //   display: true,
        //   text: 'Chart.js Bar Chart',
        // },
        legend: {
          display: false,
          position: 'top' as const,
        },
        datalabels: {
          color: '#fff',
          anchor: 'end' as const,
          align: 'start' as const,
          offset: 8,
          clip: true,
          formatter: (value) => {
            return t('stats.songWithCount', { count: value });
          },
        },
      },
      scales: {
        x: {
          ticks: {
            precision: 0,
          },
        },
      },
      // animation: false,
      animation: {
        duration: 1000,
      },
    };

    const totalGames = Object.values(savedStats).reduce((accum, value) => accum + value, 0);
    const winPercentage = totalGames === 0
      ? 0
      : 1 - (savedStats['-1'] || 0) / totalGames;

    return (
      <>
        <div className={styles.container}>
          <h1 className={styles.title}>{t('title')}</h1>
          <h2>{t('stats.title')}</h2>
          <div>
            <Button variant="secondary" onClick={this.handleTogglePause}>
              {paused ? t('stats.resume') : t('stats.pause')}
            </Button>
            {' '}
            <Button
              variant="tertiary"
              onClick={this.handleResetStats}
              disabled={totalGames === 0}
            >
              {t('stats.reset')}
            </Button>
          </div>
          {paused && <p>{t('stats.pausedNote')}</p>}
          {totalGames === 0 ? (
            <p>{t('stats.noGames')}</p>
          ) : (
            <>
              <p>{t('stats.winPercentage', { percentage: (winPercentage * 100).toFixed(2) })}</p>
              <table>
                <thead>
                  <tr>
                    <th>{t('stats.time')}</th>
                    <th>{t('stats.songs')}</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(parsedStats).map(([key, value]) => (
                    <tr key={key}>
                      <td>{key}</td>
                      <td>{value}</td>
                      <td>{(value / (totalGames) * 100).toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <BarChart options={chartOptions} data={chartData} />
            </>
          )}
        </div>
      </>
    );
  }
}

export default Stats;

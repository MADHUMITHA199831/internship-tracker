import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend);

export const chartTheme = {
  color: '#cbd5e1',
  grid: 'rgba(148, 163, 184, 0.1)'
};

export const defaultChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: chartTheme.color } }
  },
  scales: {
    x: { ticks: { color: chartTheme.color }, grid: { color: chartTheme.grid } },
    y: { ticks: { color: chartTheme.color }, grid: { color: chartTheme.grid } }
  }
};

import type { Meta, StoryObj } from '@storybook/react';
import { SparklineChart } from '../components/ui/SparklineChart';
import React from 'react';

const meta: Meta<typeof SparklineChart> = {
  title: 'UI/SparklineChart',
  component: SparklineChart,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="p-12 bg-black min-h-[150px] flex items-center justify-center">
        <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-lg flex items-center justify-center">
          <Story />
        </div>
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SparklineChart>;

export const Default: Story = {
  args: {
    data: [10, 15, 8, 20, 18, 25, 30],
  },
};

export const PositiveTrend: Story = {
  args: {
    data: [5, 10, 12, 18, 20, 28, 32, 45, 50],
    color: '#10b981', // green
  },
};

export const NegativeTrend: Story = {
  args: {
    data: [50, 45, 38, 30, 32, 25, 18, 12, 5],
    color: '#ef4444', // red
  },
};

export const Fluctuating: Story = {
  args: {
    data: [10, 50, 15, 45, 20, 40, 12, 48, 25],
    color: '#eab308', // yellow/gold
  },
};

export const LargeSparkline: Story = {
  args: {
    data: [10, 20, 15, 25, 22, 35, 30, 45, 40, 55, 50, 65],
    width: 200,
    height: 60,
    color: '#6366f1', // indigo
  },
};

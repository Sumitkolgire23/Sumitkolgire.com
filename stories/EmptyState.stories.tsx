import type { Meta, StoryObj } from '@storybook/react';
import { EmptyState } from '../components/wabi/EmptyState';
import React from 'react';

const meta: Meta<typeof EmptyState> = {
  title: 'Wabi/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="p-12 bg-black min-h-[400px] flex items-center justify-center">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof EmptyState>;

export const Articles: Story = {
  args: {
    variant: 'articles',
  },
};

export const Diary: Story = {
  args: {
    variant: 'diary',
  },
};

export const Ideas: Story = {
  args: {
    variant: 'ideas',
  },
};

export const Results: Story = {
  args: {
    variant: 'results',
  },
};

export const Connection: Story = {
  args: {
    variant: 'connection',
  },
};

export const CustomContent: Story = {
  args: {
    variant: 'articles',
    title: 'No Documents Found',
    description: 'We searched high and low but could not find any scrolls in the library.',
    actionLabel: 'Create New Article',
    onAction: () => alert('Action clicked!'),
  },
};

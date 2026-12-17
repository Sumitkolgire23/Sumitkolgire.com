import type { Meta, StoryObj } from '@storybook/react';
import { SocialShare } from '../components/ui/SocialShare';
import React from 'react';

const meta: Meta<typeof SocialShare> = {
  title: 'UI/SocialShare',
  component: SocialShare,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="p-12 bg-black min-h-[150px] flex items-center justify-center">
        <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-lg">
          <Story />
        </div>
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SocialShare>;

export const Default: Story = {
  args: {
    title: 'My Awesome Blog Post',
  },
};

export const CustomTitle: Story = {
  args: {
    title: 'Optimizing System Architecture Performance',
  },
};

import type { Meta, StoryObj } from '@storybook/react';
import { CurrentlyBuilding } from '../components/ui/CurrentlyBuilding';
import React, { useEffect, useState } from 'react';

const meta: Meta<typeof CurrentlyBuilding> = {
  title: 'UI/CurrentlyBuilding',
  component: CurrentlyBuilding,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="p-12 bg-black min-h-[150px] flex flex-col justify-center">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof CurrentlyBuilding>;

// A helper decorator to mock the fetch response for `/api/site/config`
const createFetchMock = (response: unknown, ok = true, delay = 0) => {
  return function FetchMockDecorator(StoryComponent: React.ComponentType) {
    // We use a key to force remounting when the mock changes
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
      const originalFetch = window.fetch;
      window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/api/site/config?key=currently_building')) {
          if (delay > 0) {
            await new Promise((resolve) => setTimeout(resolve, delay));
          }
          return {
            ok,
            status: ok ? 200 : 500,
            json: async () => response,
          } as Response;
        }
        return originalFetch(input, init);
      };

      const id = window.setTimeout(() => setMounted(true), 0);

      return () => {
        window.clearTimeout(id);
        window.fetch = originalFetch;
      };
    }, []);

    if (!mounted) return <></>;
    return <StoryComponent />;
  };
};

export const LoadingState: Story = {
  decorators: [
    createFetchMock(null, true, 999999), // Infinite delay to keep it loading
  ],
};

export const ActiveBuild: Story = {
  decorators: [
    createFetchMock({ value: "Redesigning Ink-Glow Card Aesthetics" }, true, 300),
  ],
};

export const FetchErrorOrNoActiveBuild: Story = {
  decorators: [
    createFetchMock({ value: null }, true, 100),
    (Story) => (
      <div>
        <div className="text-[10px] text-zinc-500 font-mono mb-4 text-center">
          [Below component should render nothing (null) since there is no active build]
        </div>
        <Story />
      </div>
    ),
  ],
};

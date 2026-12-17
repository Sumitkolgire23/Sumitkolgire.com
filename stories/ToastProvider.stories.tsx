import type { Meta, StoryObj } from '@storybook/react';
import { ToastProvider, useToast } from '../components/ui/ToastProvider';
import React from 'react';

// A consumer component to trigger toasts
function ToastDemo() {
  const { success, error, warning, info, toast } = useToast();

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="text-[11px] font-mono text-zinc-400 text-center max-w-sm leading-relaxed">
        Click the buttons below to trigger toast notifications. Up to 3 toasts can stack on the bottom-right of the screen.
      </div>
      <div className="flex flex-wrap gap-3 justify-center">
        <button
          onClick={() => success('Database synchronization successful! Data is now consistent.')}
          className="font-mono text-[10px] font-bold text-emerald-500 border border-emerald-500/30 hover:border-emerald-500 px-4 py-2 rounded bg-zinc-900 transition-colors cursor-pointer"
        >
          Trigger Success
        </button>
        <button
          onClick={() => error('Database link disconnected. Reconnection attempt failed.')}
          className="font-mono text-[10px] font-bold text-red-500 border border-red-500/30 hover:border-red-500 px-4 py-2 rounded bg-zinc-900 transition-colors cursor-pointer"
        >
          Trigger Error
        </button>
        <button
          onClick={() => warning('Low system memory detected. Degraded mode activated.')}
          className="font-mono text-[10px] font-bold text-amber-500 border border-amber-500/30 hover:border-amber-500 px-4 py-2 rounded bg-zinc-900 transition-colors cursor-pointer"
        >
          Trigger Warning
        </button>
        <button
          onClick={() => info('Syncing context. Stand by for details.')}
          className="font-mono text-[10px] font-bold text-sky-500 border border-sky-500/30 hover:border-sky-500 px-4 py-2 rounded bg-zinc-900 transition-colors cursor-pointer"
        >
          Trigger Info
        </button>
        <button
          onClick={() => toast('Custom message with a 10-second timer.', 'info', 10000)}
          className="font-mono text-[10px] font-bold text-white border border-white/20 hover:border-white px-4 py-2 rounded bg-zinc-900 transition-colors cursor-pointer"
        >
          Trigger Custom (10s)
        </button>
      </div>
    </div>
  );
}

const meta: Meta<typeof ToastProvider> = {
  title: 'UI/ToastProvider',
  component: ToastProvider,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="p-12 bg-black min-h-[350px] flex items-center justify-center relative overflow-hidden">
        {/* We place the Story in a relative container, but notice ToastProvider uses fixed positioning, */}
        {/* so it will render on the viewport bottom-right. */}
        <div className="w-full max-w-lg">
          <Story />
        </div>
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ToastProvider>;

export const Default: Story = {
  args: {
    children: <ToastDemo />,
  },
};

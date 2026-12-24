import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

export async function renderScreen(element: React.ReactElement) {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(element);
  });
  return renderer;
}

export function text(renderer: ReactTestRenderer.ReactTestRenderer): string {
  return JSON.stringify(renderer.toJSON());
}

export function findButtons(renderer: ReactTestRenderer.ReactTestRenderer, label: string) {
  // The Button wrapper and the Pressable inside it carry the same props: count each button once.
  const isButton = (n: ReactTestRenderer.ReactTestInstance) =>
    n.props.accessibilityLabel === label && typeof n.props.onPress === 'function';
  return renderer.root.findAll((n) => isButton(n) && !(n.parent && isButton(n.parent)));
}

export async function press(renderer: ReactTestRenderer.ReactTestRenderer, label: string, index = 0) {
  const target = findButtons(renderer, label)[index];
  if (!target) throw new Error(`No button labelled "${label}"`);
  await ReactTestRenderer.act(async () => {
    target.props.onPress();
  });
}

export function hasButton(renderer: ReactTestRenderer.ReactTestRenderer, pattern: RegExp): boolean {
  return renderer.root.findAll(
    (n) =>
      typeof n.props.accessibilityLabel === 'string' &&
      pattern.test(n.props.accessibilityLabel) &&
      typeof n.props.onPress === 'function',
  ).length > 0;
}

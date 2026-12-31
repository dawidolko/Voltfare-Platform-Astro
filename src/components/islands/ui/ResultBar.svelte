<!--
  The result of a calculator while its fields are being edited on a phone: a
  bar at the bottom with the main figures, shown only when the full result is
  off the screen. The whole bar is a link to the result. It leaves the corner of
  the floating buttons free.
-->
<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    target: string;
    items: { label: string; value: string }[];
    linkLabel: string;
  }

  let { target, items, linkLabel }: Props = $props();
  let away = $state(false);

  onMount(() => {
    const result = document.getElementById(target);
    if (!result) return;
    const observer = new IntersectionObserver(([entry]) => {
      away = !entry.isIntersecting && entry.boundingClientRect.top > 0;
    });
    observer.observe(result);
    return () => observer.disconnect();
  });
</script>

{#if away}
  <a class="result-bar" href={`#${target}`}>
    {#each items as item (item.label)}
      <span class="item">
        <span class="label">{item.label}</span>
        <strong>{item.value}</strong>
      </span>
    {/each}
    <span class="visually-hidden">{linkLabel}</span>
    <svg viewBox="0 0 12 8" width="14" height="10" aria-hidden="true">
      <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" stroke-width="1.8" />
    </svg>
  </a>
{/if}

<style>
  .result-bar {
    position: fixed;
    z-index: 40;
    left: 76px;
    right: 12px;
    bottom: 12px;
    display: none;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 56px;
    padding: 8px 14px;
    border: 1px solid var(--asphalt-line);
    border-radius: var(--radius-card);
    background: var(--asphalt);
    color: #ffffff;
    text-decoration: none;
    box-shadow: var(--shadow-float);
  }

  .item {
    display: grid;
    min-width: 0;
  }

  .label {
    font-size: var(--t-xs);
    line-height: 1.3;
    color: #c2cce3;
  }

  strong {
    font-family: var(--display);
    font-size: var(--t-md);
    line-height: 1.2;
    color: var(--lcd);
    white-space: nowrap;
  }

  svg {
    flex: none;
  }

  @media (max-width: 900px) {
    .result-bar {
      display: flex;
    }
  }

  @media (max-width: 639.98px) {
    .result-bar {
      left: 12px;
      right: 76px;
    }
  }
</style>

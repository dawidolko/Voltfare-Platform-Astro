<!--
  A percentage set by dragging, on the Slider of Bits UI, with the value beside
  the label. On a touch screen only the handle moves it, so scrolling past does
  not change anything. The track appears after the page has loaded, because its
  position is an inline style that the Content-Security-Policy refuses in the
  prerendered HTML; its place is kept, so nothing jumps.
-->
<script lang="ts">
  import { Slider } from 'bits-ui';
  import { onMount, type Snippet } from 'svelte';

  interface Props {
    id: string;
    label: string;
    value: number;
    min?: number;
    max?: number;
    step?: number;
    format: (value: number) => string;
    info?: Snippet;
  }

  let {
    id,
    label,
    value = $bindable(),
    min = 0,
    max = 100,
    step = 5,
    format,
    info,
  }: Props = $props();
  let ready = $state(false);
  onMount(() => {
    ready = true;
  });
</script>

<div class="field ui-slider-field">
  <div class="label-row">
    <span class="field-label" id={`${id}-label`}>{label}</span>
    {@render info?.()}
    <output class="ui-output" for={id}>{format(value)}</output>
  </div>
  <div class="ui-slider-box">
    {#if ready}
      <Slider.Root type="single" class="ui-slider" {min} {max} {step} bind:value>
        <span class="ui-track"><Slider.Range class="ui-range" /></span>
        <Slider.Thumb
          {id}
          index={0}
          class="ui-thumb"
          aria-labelledby={`${id}-label`}
          aria-valuetext={format(value)}
        />
      </Slider.Root>
    {/if}
  </div>
</div>

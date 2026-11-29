<script lang="ts">
import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
import { shortAddress } from '#lib/address.ts';
import { splitInPlay } from '#lib/apartmentStatus.ts';
import * as NativeSelect from '#lib/components/ui/native-select/index.ts';
import type { ApartmentId } from '#lib/server/db/schema/public/Apartment.ts';
import type { ApartmentChoice, ComparedApartment } from '#lib/sideBySide.ts';

interface Props {
  label: string;
  choices: ApartmentChoice[];
  apartment: ComparedApartment | null;
  otherId: ApartmentId | undefined; // Chosen on the other side, so not choosable here.
  onchoose: (id: ApartmentId) => void;
}

const { label, choices, apartment, otherId, onchoose }: Props = $props();

const groups = $derived.by(() => {
  const { inPlay, notForUs } = splitInPlay(choices);
  return [
    { label: 'In play', group: inPlay },
    { label: 'Not for us', group: notForUs },
  ];
});
</script>

<!-- A native select, so a phone shows its own picker, laid transparent over the name so a long one
     wraps rather than being cut off at phone width. -->
<div
  class="relative rounded-md border border-input bg-gray-950 py-2 pr-8 pl-3 shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 hover:bg-gray-900"
>
  <span
    aria-hidden="true"
    class={[
      'block leading-snug font-semibold wrap-anywhere sm:text-lg',
      !apartment && 'text-muted-foreground',
    ]}
  >
    {apartment ? shortAddress(apartment.address, apartment.unit) : 'Choose an apartment'}
  </span>
  <ChevronDownIcon
    aria-hidden="true"
    class="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
  />
  <select
    class="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
    value={apartment?.id ?? ''}
    aria-label={label}
    onchange={(event) => onchoose(Number(event.currentTarget.value) as ApartmentId)}
  >
    {#if !apartment}
      <NativeSelect.Option value="" disabled>Choose an apartment</NativeSelect.Option>
    {/if}
    {#each groups as { label: groupLabel, group } (groupLabel)}
      {#if group.length > 0}
        <NativeSelect.OptGroup label={groupLabel}>
          {#each group as choice (choice.id)}
            <!-- Disabled rather than hidden, so both lists read the same. -->
            <NativeSelect.Option value={choice.id} disabled={choice.id === otherId}>
              {shortAddress(choice.address, choice.unit)}
            </NativeSelect.Option>
          {/each}
        </NativeSelect.OptGroup>
      {/if}
    {/each}
  </select>
</div>

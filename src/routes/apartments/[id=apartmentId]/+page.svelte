<script lang="ts">
import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
import Columns2Icon from '@lucide/svelte/icons/columns-2';
import { formatUnit, withUnit } from '#lib/address.ts';
import DeleteApartment from '#lib/components/apartment/DeleteApartment.svelte';
import DetailsCard from '#lib/components/apartment/DetailsCard.svelte';
import MissingTravelTimes from '#lib/components/apartment/MissingTravelTimes.svelte';
import StatusSelect from '#lib/components/apartment/StatusSelect.svelte';
import Card from '#lib/components/Card.svelte';
import DestinationList from '#lib/components/travelTimes/DestinationList.svelte';
import { Button } from '#lib/components/ui/button/index.ts';
import { formatDate } from '#lib/formatDate.ts';
import { compareSearch } from '#lib/sideBySide.ts';
import { resolve } from '$app/paths';
import type { PageProps } from './$types';

const { data }: PageProps = $props();

const unit = $derived(data.details.unit && formatUnit(data.details.unit));
</script>

<svelte:head>
  <title>{withUnit(data.address, data.details.unit)} · White Plains apartments</title>
</svelte:head>

<div class="min-h-screen py-8">
  <div class="container mx-auto max-w-6xl px-4">
    <a
      href={resolve('/')}
      class="mb-4 inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
    >
      <ArrowLeftIcon aria-hidden="true" class="size-4" />
      All apartments
    </a>
    <div class="flex items-start justify-between gap-2">
      <h1 class="text-3xl font-bold">{data.address}</h1>
      <DeleteApartment id={data.id} address={data.address} />
    </div>
    <div class="mt-2 mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
      {#if unit}
        <p class="text-lg">{unit}</p>
      {/if}
      <StatusSelect id={data.id} status={data.status} />
      <Button variant="outline" href="{resolve('/compare')}{compareSearch([data.id, undefined])}">
        <Columns2Icon aria-hidden="true" />
        Compare with…
      </Button>
    </div>

    <DetailsCard id={data.id} details={data.details} />

    {#if data.missing.length > 0}
      <MissingTravelTimes id={data.id} missing={data.missing} />
    {/if}

    {#if data.results.length > 0}
      <Card title="Travel times" description="Calculated {formatDate(data.travelTimesComputedAt)}">
        <DestinationList destinations={data.results} />
      </Card>
    {/if}
  </div>
</div>

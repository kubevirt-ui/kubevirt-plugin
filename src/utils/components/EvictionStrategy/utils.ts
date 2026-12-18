import produce from 'immer';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { ensurePath } from '@kubevirt-utils/utils/utils';

import { EVICTION_STRATEGIES } from './constants';

export type EvictionStrategyState =
  | {
      error: Error | undefined;
      evictionStrategy: undefined;
      isResolved: false;
    }
  | {
      error: undefined;
      evictionStrategy: string;
      isResolved: true;
    };

export const getEffectiveEvictionStrategyState = (
  vmEvictionStrategy: string | undefined,
  clusterEvictionStrategyState: EvictionStrategyState,
): EvictionStrategyState =>
  vmEvictionStrategy === undefined
    ? clusterEvictionStrategyState
    : {
        error: undefined,
        evictionStrategy: vmEvictionStrategy,
        isResolved: true,
      };

export const produceVMWithEvictionStrategy = (
  vm: V1VirtualMachine,
  isChecked: boolean,
): V1VirtualMachine =>
  produce(vm, (vmDraft) => {
    ensurePath(vmDraft, ['spec.template.spec']);
    vmDraft.spec.template.spec.evictionStrategy = isChecked
      ? EVICTION_STRATEGIES.LiveMigrate
      : EVICTION_STRATEGIES.None;
  });

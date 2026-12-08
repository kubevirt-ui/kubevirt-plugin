import { useEffect, useState } from 'react';

import { type IoK8sApiCoreV1Node } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';

import { withOperatorPredicate } from '../../../utils/predicates';
import { type AffinityLabel } from '../../../utils/types';

export const useNodeLabelQualifier = <T extends AffinityLabel = AffinityLabel>(
  nodes: IoK8sApiCoreV1Node[],
  isNodesLoaded: boolean,
  constraints: T[],
): IoK8sApiCoreV1Node[] => {
  const [qualifiedNodes, setQualifiedNodes] = useState([]);

  useEffect(() => {
    const filteredConstraints = constraints.filter(({ key }) => !!key);
    if (!isEmpty(filteredConstraints) && isNodesLoaded) {
      const suitableNodes = [];
      for (const node of nodes || []) {
        const nodeLabels = node?.metadata?.labels ?? {};
        if (
          nodeLabels &&
          filteredConstraints.every((label) => withOperatorPredicate(nodeLabels, label))
        ) {
          suitableNodes.push(node);
        }
      }
      setQualifiedNodes(suitableNodes);
    }
  }, [constraints, nodes, isNodesLoaded]);

  return qualifiedNodes;
};

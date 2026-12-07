import type { FC } from 'react';

import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { useVMTemplateSource } from '@kubevirt-utils/resources/template/hooks/useVmTemplateSource/useVMTemplateSource';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';

type BootSourceProps = {
  template: Template;
};

const BootSource: FC<BootSourceProps> = ({ template }) => {
  const { t } = useKubevirtTranslation();
  const { isBootSourceAvailable } = useVMTemplateSource(template);

  return (
    <DescriptionItem
      descriptionData={isBootSourceAvailable ? t('Available') : t('Unavailable')}
      descriptionHeader={t('Boot source')}
    />
  );
};

export default BootSource;

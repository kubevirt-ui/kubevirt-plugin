import { generateK8sServiceName } from './nameGenerators';

describe('generateK8sServiceName', () => {
  it('keeps normalized RDP Service names unique through their suffixes', () => {
    const firstName = generateK8sServiceName({
      name: 'win-vm',
      prefix: 'rdp',
      suffix: 'rdp-a1b2',
    });
    const secondName = generateK8sServiceName({
      name: 'win--vm',
      prefix: 'rdp',
      suffix: 'rdp-c3d4',
    });

    expect(firstName).toBe('win-vm-rdp-a1b2');
    expect(secondName).toBe('win-vm-rdp-c3d4');
    expect(firstName).not.toBe(secondName);
  });
});

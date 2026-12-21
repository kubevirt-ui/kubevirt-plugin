import { configure, fireEvent, render, screen } from '@testing-library/react';

import LabelRow from './LabelRow';

const defaultProps = {
  existingKeys: [],
  label: { key: '', value: '' },
  onChange: jest.fn(),
  onDelete: jest.fn(),
};

describe('LabelRow', () => {
  beforeAll(() => {
    configure({ testIdAttribute: 'data-test' });
  });

  afterAll(() => {
    configure({ testIdAttribute: 'data-testid' });
  });

  it('indicates key validation error on the key input, not the value input', () => {
    render(<LabelRow {...defaultProps} label={{ key: '-', value: '' }} />);

    const keyInput = screen.getByRole('textbox', { name: 'Label key' });
    const valueInput = screen.getByRole('textbox', { name: 'label value' });

    fireEvent.blur(keyInput);

    expect(screen.getByText('Invalid key name format')).toBeInTheDocument();
    expect(screen.getByTestId('label-key-input')).toHaveClass('pf-m-error');
    expect(valueInput).toHaveAttribute('aria-invalid', 'false');
  });

  it('indicates value validation error on the value input, not the key input', () => {
    render(<LabelRow {...defaultProps} label={{ key: 'app', value: '-' }} />);

    const valueInput = screen.getByRole('textbox', { name: 'label value' });

    fireEvent.blur(valueInput);

    expect(screen.getByText('Invalid label value format')).toBeInTheDocument();
    expect(valueInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('label-key-input')).not.toHaveClass('pf-m-error');
  });

  it('indicates both errors on their respective inputs when both key and value are invalid', () => {
    render(<LabelRow {...defaultProps} label={{ key: '-', value: '-' }} />);

    const keyInput = screen.getByRole('textbox', { name: 'Label key' });
    const valueInput = screen.getByRole('textbox', { name: 'label value' });

    fireEvent.blur(keyInput);
    fireEvent.blur(valueInput);

    expect(screen.getByText('Invalid key name format')).toBeInTheDocument();
    expect(screen.getByText('Invalid label value format')).toBeInTheDocument();
    expect(screen.getByTestId('label-key-input')).toHaveClass('pf-m-error');
    expect(valueInput).toHaveAttribute('aria-invalid', 'true');
  });
});

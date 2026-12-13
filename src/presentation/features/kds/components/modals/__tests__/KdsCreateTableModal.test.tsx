import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KdsCreateTableModal } from '../KdsCreateTableModal';
import { createMockKdsController } from '../../../../../../../test/factories/kdsControllerFactory';

describe('KdsCreateTableModal', () => {
  it('[B] renders nothing when isCreateTableModalOpen is false', () => {
    const ctrl = createMockKdsController({ isCreateTableModalOpen: false });
    const { container } = render(<KdsCreateTableModal ctrl={ctrl} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('[A] disables submit button when table number is empty or whitespace only', () => {
    const ctrl = createMockKdsController({
      isCreateTableModalOpen: true,
      newTableNo: '   ',
    });

    render(<KdsCreateTableModal ctrl={ctrl} />);

    expect(screen.getByRole('button', { name: 'Tạo Bàn Ăn' })).toBeDisabled();
  });

  it('[N] updates form fields, selects station, and submits create table form', async () => {
    const user = userEvent.setup();
    const setNewTableNo = vi.fn();
    const setNewTableName = vi.fn();
    const setNewTableZone = vi.fn();
    const setNewTableStationId = vi.fn();
    const handleCreateTable = vi.fn((e: React.FormEvent) => e.preventDefault());

    const ctrl = createMockKdsController({
      isCreateTableModalOpen: true,
      newTableNo: 'T12',
      newTableName: '',
      newTableZone: '',
      newTableStationId: '',
      setNewTableNo,
      setNewTableName,
      setNewTableZone,
      setNewTableStationId,
      handleCreateTable,
    });

    render(<KdsCreateTableModal ctrl={ctrl} />);

    await user.type(screen.getByPlaceholderText(/Ví dụ: T01, B12/i), 'A');
    expect(setNewTableNo).toHaveBeenCalled();

    await user.type(screen.getByPlaceholderText(/Bàn 01 - Khu Ban Công/i), 'VIP');
    expect(setNewTableName).toHaveBeenCalled();

    await user.type(screen.getByPlaceholderText(/Khu Trong Nhà/i), 'Tầng 2');
    expect(setNewTableZone).toHaveBeenCalled();

    await user.selectOptions(screen.getByRole('combobox'), 'st-2');
    expect(setNewTableStationId).toHaveBeenCalledWith('st-2');

    const submitBtn = screen.getByRole('button', { name: 'Tạo Bàn Ăn' });
    expect(submitBtn).toBeEnabled();
    await user.click(submitBtn);
    expect(handleCreateTable).toHaveBeenCalledTimes(1);
  });

  it('[B] falls back capacity to 4 when capacity input is cleared', async () => {
    const user = userEvent.setup();
    const setNewTableCapacity = vi.fn();
    const ctrl = createMockKdsController({
      isCreateTableModalOpen: true,
      newTableNo: 'T10',
      newTableCapacity: 6,
      setNewTableCapacity,
    });

    render(<KdsCreateTableModal ctrl={ctrl} />);

    const capacityInput = screen.getByRole('spinbutton');
    await user.clear(capacityInput);
    expect(setNewTableCapacity).toHaveBeenCalledWith(4);
  });

  it('[B] disables submit button while creating and closes modal on Cancel', async () => {
    const user = userEvent.setup();
    const setIsCreateTableModalOpen = vi.fn();
    const ctrl = createMockKdsController({
      isCreateTableModalOpen: true,
      newTableNo: 'T10',
      isSubmittingCreateTable: true,
      setIsCreateTableModalOpen,
    });

    render(<KdsCreateTableModal ctrl={ctrl} />);

    expect(screen.getByRole('button', { name: 'Đang Tạo...' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(setIsCreateTableModalOpen).toHaveBeenCalledWith(false);
  });
});

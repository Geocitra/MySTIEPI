import { Outlet } from 'react-router-dom';
import type { ModalContextData } from '../../types/campus';
import { ActionModal } from '../modals/ActionModal';
import { FooterSection } from '../sections/FooterSection';
import { Navbar } from '../sections/Navbar';
import { CampusChatbot } from '../ui/CampusChatbot';

interface PublicLayoutProps {
  modalData: ModalContextData | null;
  onOpenModal: (ctx: ModalContextData) => void;
  onCloseModal: () => void;
}

export function PublicLayout({ modalData, onOpenModal, onCloseModal }: PublicLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-white text-[#18181B]">
      <Navbar onOpenModal={onOpenModal} />

      <main className="flex-1">
        <Outlet />
      </main>

      <FooterSection onOpenModal={onOpenModal} />
      <ActionModal modalData={modalData} onClose={onCloseModal} />
      <CampusChatbot hideFloating={Boolean(modalData)} />
    </div>
  );
}

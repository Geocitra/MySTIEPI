import { SaturdaysHome } from '../themes/saturdays/SaturdaysHome';
import type { ModalContextData } from '../types/campus';

interface HomePageProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

export function HomePage({ onOpenModal }: HomePageProps) {
  return <SaturdaysHome onOpenModal={onOpenModal} />;
}

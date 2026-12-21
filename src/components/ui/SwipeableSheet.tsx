import { AnimatePresence, motion, type PanInfo, useMotionValue, useTransform } from 'framer-motion';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  MODAL_OVERLAY_VARIANTS,
  MODAL_WINDOW_VARIANTS,
  SPRING_SHEET,
} from '../../constants/motion';

export type SheetMode = 'sheet' | 'drawer' | 'modal';

interface SwipeableSheetProps {
  open: boolean;
  mode: SheetMode;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  panelClassName?: string;
  backdropClassName?: string;
  showHandle?: boolean;
  panelRef?: React.Ref<HTMLDivElement>;
  children: ReactNode;
}

/**
 * Unified gesture-driven sheet/drawer/modal portal with smooth swipe-to-dismiss
 * on mobile sheets (drag down) and tablet portrait drawers (drag right).
 */
export function SwipeableSheet({
  open,
  mode,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  panelClassName = '',
  backdropClassName = 'bg-zinc-950/45 backdrop-blur-sm',
  showHandle = true,
  panelRef,
  children,
}: SwipeableSheetProps) {
  const dragY = useMotionValue(0);
  const dragX = useMotionValue(0);

  const sheetBackdropOpacity = useTransform(dragY, [0, 260], [1, 0.25]);
  const drawerBackdropOpacity = useTransform(dragX, [0, 260], [1, 0.25]);

  const handleSheetDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 420) {
      onClose();
    }
  };

  const handleDrawerDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 90 || info.velocity.x > 420) {
      onClose();
    }
  };

  const isSheet = mode === 'sheet';
  const isDrawer = mode === 'drawer';

  const node = (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          className={
            isDrawer
              ? 'fixed inset-0 z-50'
              : isSheet
                ? 'fixed inset-0 z-50 flex items-end justify-center'
                : 'fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4'
          }
        >
          <motion.div
            variants={MODAL_OVERLAY_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            style={
              isSheet
                ? { opacity: sheetBackdropOpacity }
                : isDrawer
                  ? { opacity: drawerBackdropOpacity }
                  : undefined
            }
            onClick={onClose}
            className={`fixed inset-0 ${backdropClassName}`}
          />

          {isDrawer ? (
            <motion.div
              ref={panelRef}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={SPRING_SHEET}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{ left: 0.04, right: 0.35 }}
              style={{ x: dragX }}
              onDragEnd={handleDrawerDragEnd}
              className={`relative z-10 ${panelClassName}`}
            >
              {children}
            </motion.div>
          ) : isSheet ? (
            <motion.div
              ref={panelRef}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={SPRING_SHEET}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.05, bottom: 0.35 }}
              style={{ y: dragY }}
              onDragEnd={handleSheetDragEnd}
              className={`relative z-10 ${panelClassName}`}
            >
              {showHandle && (
                <div className="mx-auto mt-3 mb-1 h-1 w-10 shrink-0 rounded-full bg-zinc-300 transition-colors dark:bg-zinc-700" />
              )}
              {children}
            </motion.div>
          ) : (
            <motion.div
              ref={panelRef}
              variants={MODAL_WINDOW_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              className={`relative z-10 ${panelClassName}`}
            >
              {children}
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return node;
  return createPortal(node, document.body);
}

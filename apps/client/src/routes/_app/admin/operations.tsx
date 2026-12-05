import { createFileRoute } from '@tanstack/react-router';
import { OperationsPage } from '@/modules/admin/operations/OperationsPage';

export const Route = createFileRoute('/_app/admin/operations')({
  component: OperationsPage,
});

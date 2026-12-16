import { IOpalFinesMapping } from './opal-fines-mapping.interface';

export interface IOpalFinesFileTypeMapping extends IOpalFinesMapping {
  mime_type: string;
}

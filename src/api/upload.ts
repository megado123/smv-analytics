import { parseFiles } from '../parser';
import { UploadResponse } from '../types/finance';

export async function uploadFiles(files: File[]): Promise<UploadResponse> {
  return parseFiles(files);
}

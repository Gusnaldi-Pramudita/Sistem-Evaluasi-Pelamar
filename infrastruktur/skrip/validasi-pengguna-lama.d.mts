export interface PenggunaLama {
  id: string;
  nama: string;
  username: string;
  hashKataSandi: string;
  namaPeran: string;
  izin: string[];
  aktif: boolean;
  wajibGantiKataSandi: boolean;
  versiSesi: number;
  dibuatPada: Date;
}

export const izinBawaanPeran: Map<string, string[]>;
export function validasiPenggunaLama(parsed: unknown): PenggunaLama[];

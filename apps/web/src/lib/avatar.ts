// 회원 프로필 사진 주소(avatars 버킷은 공개). 사진이 없으면 null → Avatar가 활동명 첫 글자를 보여 준다
export function avatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${path}`;
}

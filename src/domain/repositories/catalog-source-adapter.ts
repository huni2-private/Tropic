// Design Ref: §3.5 — 외부 카탈로그 소스(네이버 검색 API 등)에서 원시 작품 데이터를 가져오는 계약.
// 신규 플랫폼을 시딩 소스로 추가할 때 이 인터페이스만 구현하면 SeedService 변경 없이 연동된다.
//
// 주의: infoUrl은 원본 소스(예: 네이버 도서 정보 페이지)의 참고 링크일 뿐, 리디북스·카카오페이지 등
// 실제 열람 플랫폼 링크가 아니다. PlatformLink(작품 상세의 "정식 플랫폼에서 보기" 버튼용)는
// 이 어댑터로 자동 확보되지 않으며, 별도 소스나 어드민 수동 입력이 필요하다 (SeedService 주석 참고).
export interface RawWorkData {
  title: string;
  author: string;
  coverImageUrl: string | null;
  synopsis: string | null;
  infoUrl: string;
}

export interface CatalogSourceAdapter {
  fetchByQuery(query: string): Promise<RawWorkData[]>;
}

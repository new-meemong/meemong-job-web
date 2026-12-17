export interface JobAuthor {
  id: number;
  displayName: string | null;
  profilePictureURL: string | null;
  socialCode: string;
}

export interface UserType {
  id: string;
  DisplayName: string;
  ProfilePictureURL: string;
  Role: number;
  Sex: string;
  Email: string;
  Korean: string;
  FcmToken: string;

  profileUrl?: string;
}

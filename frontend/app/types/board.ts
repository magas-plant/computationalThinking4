// A board holds objects; every object belongs to exactly one board.
export interface Board {
  id: string
  name: string
  createdAt: string
  // Only the overview gets the members.
  members?: readonly Member[]
}

export interface Member {
  id: string
  name: string
  avatarUrl?: string
}

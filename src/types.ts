export interface Post {
  id: number | string
  userId?: number
  title: string
  body: string
  summary?: string
  tags: string[]
  author: string
  authorPhoto?: string
  initials: string
  date: string
  likes: number
  liked: boolean
  emoji?: string
  bg?: string
  tag?: string
  content?: string
  avatarColor?: string
  reactions?: { likes?: number }
}

export interface ApiPost {
  id: number
  userId: number
  title: string
  body?: string
  summary?: string
  tags?: string[]
  author?: string
  authorPhoto?: string
  initials?: string
  date?: string
  likes?: number
  liked?: boolean
  reactions?: { likes?: number }
}

export interface User {
  id: number | string
  firstName: string
  lastName: string
  username: string
  image: string
  company?: { title?: string }
}

export interface PostForm {
  title: string
  summary: string
  content: string
  tags: string[]
  userId: string
}

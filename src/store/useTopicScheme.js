import { create } from 'zustand'

// How topics are grouped across the site. There used to be a choice between the
// book's chapters and the classic GATE Overflow topics; the site now always uses
// the classic topics (533, and the classic sectional mocks). Code that asks for
// the scheme keeps working and always gets 'topics'.
export const TOPIC_SCHEMES = ['topics']

export const useTopicScheme = create(() => ({ scheme: 'topics' }))

export const currentTopicScheme = () => 'topics'

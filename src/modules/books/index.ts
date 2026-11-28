import type { StarterModule } from '../types'
import { Books } from './Collections/Books'
import { LibraryCategories } from './Collections/LibraryCategories'
import { BooksBlock } from './blocks/BooksBlock/config'

export const booksModule: StarterModule = {
  key: 'books',
  collections: [Books, LibraryCategories],
  blocks: [BooksBlock],
  previewRoutes: {
    books: '/books',
  },
  searchCollections: ['books'],
  redirectCollections: ['books'],
  linkable: true,
}

import { defineArrayMember, defineType } from 'sanity'

/**
 * The page builder: `sections[]` on `homePage` and `page`.
 * Groups are the source of truth — every block is in exactly one group,
 * and both page types share this full list.
 */
export const SECTION_GROUPS = [
  {
    name: 'layout',
    title: 'Layout & calls to action',
    of: ['heroSection', 'innerHeroSection', 'marqueeSection', 'ctaSection'],
  },
  {
    name: 'work',
    title: 'Work',
    of: ['caseStudiesSection', 'servicesSection', 'capabilitiesSection', 'testimonialsSection'],
  },
  {
    name: 'media',
    title: 'Media',
    of: ['imageDividerSection', 'partnersSection', 'techStackSection'],
  },
  {
    name: 'content',
    title: 'Content',
    of: [
      'aboutSection',
      'richTextSection',
      'faqSection',
      'latestPostsSection',
      'statsSection',
      'formSection',
      'creditsSection',
    ],
  },
] as const

export const SECTION_TYPES = SECTION_GROUPS.flatMap((group) => group.of)

export const pageBuilder = defineType({
  name: 'pageBuilder',
  title: 'Sections',
  type: 'array',
  of: SECTION_TYPES.map((type) => defineArrayMember({ type })),
  options: {
    insertMenu: {
      filter: true,
      groups: SECTION_GROUPS.map((group) => ({
        name: group.name,
        title: group.title,
        of: [...group.of],
      })),
      // Tiles with a thumbnail per block. Images live in apps/studio/static/block-previews/
      // (served at /static/…) and are regenerated with `pnpm block-previews` in apps/web.
      views: [
        { name: 'grid', previewImageUrl: (schemaTypeName) => `/static/block-previews/${schemaTypeName}.png` },
        { name: 'list' },
      ],
    },
  },
})

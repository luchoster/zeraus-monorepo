import { defineArrayMember, defineField, defineType } from 'sanity'
import { CaseIcon } from '@sanity/icons'
import { sectionFields, sectionFieldset } from '../shared/sectionFields'

export const caseStudiesSection = defineType({
  name: 'caseStudiesSection',
  title: 'Recent work',
  type: 'object',
  icon: CaseIcon,
  fieldsets: [sectionFieldset],
  fields: [
    defineField({
      name: 'layout',
      title: 'Layout',
      type: 'string',
      description:
        'Pinned: heading stays on the left while cards scroll on the right. Stack: full-width cards that slide over each other (calmer, static list when the visitor prefers reduced motion).',
      options: {
        list: [
          { title: 'Pinned (heading left, cards right)', value: 'pinned' },
          { title: 'Stack (full-width cards)', value: 'stack' },
        ],
        layout: 'radio',
      },
      initialValue: 'pinned',
    }),
    defineField({ name: 'heading', title: 'Heading', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'description', title: 'Description', type: 'simplePortableText' }),
    defineField({ name: 'cta', title: 'Button', type: 'link' }),
    defineField({
      name: 'limit',
      title: 'Max cards',
      type: 'number',
      description: 'Leave empty to show all.',
      validation: (rule) => rule.integer().min(1),
    }),
    defineField({
      name: 'caseStudies',
      title: 'Case studies',
      type: 'array',
      description: 'Leave empty to show featured case studies in their order.',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'caseStudy' }] })],
      validation: (rule) => rule.unique(),
    }),
    ...sectionFields,
  ],
  preview: {
    select: { title: 'heading', items: 'caseStudies', layout: 'layout' },
    prepare({ title, items, layout }) {
      const count = Array.isArray(items) ? items.length : 0
      const kind = layout === 'stack' ? 'stack' : 'pinned'
      return {
        title: title || 'Recent work',
        subtitle: `Recent work · ${count ? count : 'featured'} · ${kind}`,
      }
    },
  },
})

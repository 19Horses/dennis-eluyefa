import {defineField, defineType} from 'sanity'

export const siteSettingsType = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  fields: [
    defineField({
      name: 'workBackground',
      title: 'Work page background colour',
      description: 'Hex colour, e.g. #000000',
      type: 'string',
      initialValue: '#000000',
      validation: (rule) =>
        rule.regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, {name: 'hex colour'}),
    }),
    defineField({
      name: 'mobileProjectBackground',
      title: 'Mobile project background colour',
      description: 'Hex colour behind project images on mobile, e.g. #FFFFFF',
      type: 'string',
      initialValue: '#FFFFFF',
      validation: (rule) =>
        rule.regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, {name: 'hex colour'}),
    }),
    defineField({
      name: 'showTiktok',
      title: 'Show TikTok link in footer',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {prepare: () => ({title: 'Site settings'})},
})

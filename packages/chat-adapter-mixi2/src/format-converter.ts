import { BaseFormatConverter, paragraph, root, text, toPlainText } from 'chat'

/** Converts between mixi2 plain text and the mdast used by Chat SDK */
export class Mixi2FormatConverter extends BaseFormatConverter {
  readonly toAst: BaseFormatConverter['toAst'] = (platformText) => {
    const textNode = text(platformText)
    const paragraphNode = paragraph([textNode])

    return root([paragraphNode])
  }

  readonly fromAst: BaseFormatConverter['fromAst'] = (ast) => {
    return toPlainText(ast)
  }
}

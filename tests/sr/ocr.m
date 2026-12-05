// 022bf decision 3: VoiceOver's caption frames read by macOS Vision's text
// recognition (VNRecognizeTextRequest), as the speech capture's memo read
// them: the accurate level, en-US, language correction off.
//
// Built by tests/sr/ocr-build.ts, in a workflow step before the tests; the
// fixture never compiles it. Usage:
//
//   ocr <png> [...]   For each frame, one line: "<path>\t<revision>\t<text>",
//                     its recognised lines top to bottom, separated by U+001F
//                     (the reader, captions.ts, joins them by decision 5).
//                     A frame that cannot be read is "<path>\t-\t"; the
//                     helper exits 2 only if every frame is.
//   ocr --check       The request's supported, default and current revisions.
//
// Revision 3, or nothing: the request asks for
// VNRecognizeTextRequestRevision3 by name. If it is not supported, the helper
// exits 3 naming it, and never falls back to another model. Each line says
// the revision its request ran with: the one set, since a request for an
// unsupported revision fails rather than run another (the change review's
// Low 9). SR_OCR_WITHOUT_REVISION=3, a test
// switch, makes revision 3 unavailable, so the refusal can be seen.
#import <CoreGraphics/CoreGraphics.h>
#import <Foundation/Foundation.h>
#import <ImageIO/ImageIO.h>
#import <Vision/Vision.h>

static NSIndexSet *supported(void) {
  NSMutableIndexSet *s = [[VNRecognizeTextRequest supportedRevisions] mutableCopy];
  const char *without = getenv("SR_OCR_WITHOUT_REVISION");
  if (without && *without) [s removeIndex:(NSUInteger)atoi(without)];
  return s;
}

static NSString *joined(NSIndexSet *s) {
  NSMutableArray *a = [NSMutableArray array];
  [s enumerateIndexesUsingBlock:^(NSUInteger i, BOOL *stop) {
    [a addObject:[NSString stringWithFormat:@"%lu", (unsigned long)i]];
  }];
  return [a componentsJoinedByString:@","];
}

int main(int argc, const char *argv[]) {
  @autoreleasepool {
    NSIndexSet *revisions = supported();
    BOOL has3 = [revisions containsIndex:VNRecognizeTextRequestRevision3];
    if (argc == 2 && strcmp(argv[1], "--check") == 0) {
      printf("supported %s default %lu current %lu\n", [joined(revisions) UTF8String],
             (unsigned long)[VNRecognizeTextRequest defaultRevision],
             (unsigned long)[VNRecognizeTextRequest currentRevision]);
      if (!has3) {
        fprintf(stderr, "VNRecognizeTextRequestRevision3 is not supported here\n");
        return 3;
      }
      return 0;
    }
    if (!has3) {
      fprintf(stderr, "VNRecognizeTextRequestRevision3 is not supported here (supported: %s)\n",
              [joined(revisions) UTF8String]);
      return 3;
    }
    // The change review's Low 8: a frame that cannot be read prints
    // "<path>\t-\t" and goes on, so it alone reads as not read; only when
    // every frame fails does the helper exit 2.
    int failed = 0;
    for (int i = 1; i < argc; i++) {
      NSURL *url = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[i]]];
      CGImageSourceRef src = CGImageSourceCreateWithURL((__bridge CFURLRef)url, NULL);
      CGImageRef image = src ? CGImageSourceCreateImageAtIndex(src, 0, NULL) : NULL;
      if (src) CFRelease(src);
      if (!image) {
        fprintf(stderr, "%s: unreadable\n", argv[i]);
        printf("%s\t-\t\n", argv[i]);
        failed++;
        continue;
      }
      VNRecognizeTextRequest *request = [[VNRecognizeTextRequest alloc] init];
      request.revision = VNRecognizeTextRequestRevision3;
      request.recognitionLevel = VNRequestTextRecognitionLevelAccurate;
      request.recognitionLanguages = @[ @"en-US" ];
      request.usesLanguageCorrection = NO;
      VNImageRequestHandler *handler = [[VNImageRequestHandler alloc] initWithCGImage:image
                                                                               options:@{}];
      NSError *error = nil;
      BOOL ok = [handler performRequests:@[ request ] error:&error];
      CGImageRelease(image);
      if (!ok) {
        fprintf(stderr, "%s: %s\n", argv[i], [[error localizedDescription] UTF8String]);
        printf("%s\t-\t\n", argv[i]);
        failed++;
        continue;
      }
      NSArray *results = [request.results
          sortedArrayUsingComparator:^NSComparisonResult(VNRecognizedTextObservation *a,
                                                         VNRecognizedTextObservation *b) {
            CGFloat ya = CGRectGetMidY(a.boundingBox), yb = CGRectGetMidY(b.boundingBox);
            return ya > yb ? NSOrderedAscending : (ya < yb ? NSOrderedDescending : NSOrderedSame);
          }];
      NSMutableArray *lines = [NSMutableArray array];
      for (VNRecognizedTextObservation *obs in results) {
        VNRecognizedText *top = [[obs topCandidates:1] firstObject];
        if (top) [lines addObject:top.string];
      }
      NSString *text = [lines componentsJoinedByString:@"\x1f"];
      text = [text stringByReplacingOccurrencesOfString:@"\t" withString:@" "];
      text = [text stringByReplacingOccurrencesOfString:@"\n" withString:@" "];
      printf("%s\t%lu\t%s\n", argv[i], (unsigned long)request.revision, [text UTF8String]);
    }
    if (argc > 1 && failed == argc - 1) return 2;
  }
  return 0;
}

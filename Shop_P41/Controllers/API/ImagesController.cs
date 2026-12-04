using Microsoft.AspNetCore.Mvc;
using Shop_P41.Services;

namespace Shop_P41.Controllers.API
{
    [Route("api/[controller]")]
    [ApiController]
    public class ImagesController : Controller
    {
        private readonly IImageService _imageService;

        public ImagesController(IImageService imageService)
        {
            _imageService = imageService;
        }

        // GET: api/images
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var images = await _imageService.GetImagesAsync();
            return Ok(images);
        }

        // POST: api/images
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] ProductImage image)
        {
            if (ModelState.IsValid)
            {
                var result = await _imageService.InsertImageAsync(image);
                return Ok(result);
            }
            return BadRequest(ModelState);
        }

        // PUT: api/images/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] ProductImage image)
        {
            if (ModelState.IsValid)
            {
                var updatedImage = await _imageService.UpdateImageAsync(id, image);
                if (updatedImage == null)
                {
                    return NotFound();
                }
                return Ok(updatedImage);
            }
            return BadRequest(ModelState);
        }

        // DELETE: api/images/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var deletedImage = await _imageService.DeleteImageAsync(id);
            if (deletedImage == null)
            {
                return NotFound();
            }
            return Ok(deletedImage);
        }
    }
}